import { createHmac, timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";
const API_URL = "https://api.mercadopago.com";
let schemaReady: Promise<void> | null = null;
export type PixCheckout = { order_id:string; status:string; qr_code:string; qr_code_base64:string; ticket_url:string|null; expires_at:string|null };
export function ensurePaymentSchema() {
  if (!schemaReady) schemaReady=(async()=>{
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'manual'`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS order_id TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS transaction_id TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS qr_code TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS qr_code_base64 TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS ticket_url TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS idempotency_key TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS payments_order_id_unique ON payments(order_id) WHERE order_id IS NOT NULL`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS payments_idempotency_unique ON payments(idempotency_key) WHERE idempotency_key IS NOT NULL`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS revenues_payment_unique ON revenues(payment_id) WHERE payment_id IS NOT NULL`;
  })().catch(e=>{schemaReady=null;throw e});
  return schemaReady;
}
async function mercadoPago(path:string,init?:RequestInit) {
  const token=process.env.MERCADOPAGO_ACCESS_TOKEN;
  if(!token) throw new Error("Mercado Pago ainda não foi configurado.");
  const response=await fetch(API_URL+path,{...init,cache:"no-store",headers:{Accept:"application/json","Content-Type":"application/json",Authorization:`Bearer ${token}`,...init?.headers}});
  const body=await response.json().catch(()=>({}));
  if(!response.ok){console.error("Mercado Pago API error",response.status,body);throw new Error(body?.message||body?.error||"O Mercado Pago não conseguiu gerar o Pix. Tente novamente.")}
  return body;
}
const paymentFrom=(order:any)=>order?.transactions?.payments?.[0]??null;
function publicPix(row:any):PixCheckout{return{order_id:row.order_id,status:row.status,qr_code:row.qr_code||"",qr_code_base64:row.qr_code_base64||"",ticket_url:row.ticket_url||null,expires_at:row.expires_at?new Date(row.expires_at).toISOString():null}}
export async function createPixOrder({appointmentId,amountCents,email}:{appointmentId:number;amountCents:number;email:string}) {
  await ensurePaymentSchema();
  const idempotencyKey=`appointment-${appointmentId}-pix-v1`;
  const [existing]=await sql`SELECT * FROM payments WHERE appointment_id=${appointmentId} AND provider='mercadopago' ORDER BY id DESC LIMIT 1`;
  if(existing?.order_id)return publicPix(existing);
  const [paymentRow]=await sql`INSERT INTO payments(appointment_id,amount_cents,payment_method,status,provider,idempotency_key) VALUES(${appointmentId},${amountCents},'pix','pending','mercadopago',${idempotencyKey}) ON CONFLICT (idempotency_key) WHERE idempotency_key IS NOT NULL DO UPDATE SET updated_at=NOW() RETURNING *`;
  const amount=(amountCents/100).toFixed(2);
  const order=await mercadoPago("/v1/orders",{method:"POST",headers:{"X-Idempotency-Key":idempotencyKey},body:JSON.stringify({type:"online",total_amount:amount,external_reference:`appointment_${appointmentId}`,processing_mode:"automatic",config:{location:{state_id:"BR-RS"}},transactions:{payments:[{amount,payment_method:{id:"pix",type:"bank_transfer"},expiration_time:"PT30M"}]},payer:{email}})});
  const transaction=paymentFrom(order),method=transaction?.payment_method??{};
  const [saved]=await sql`UPDATE payments SET order_id=${String(order.id)},external_id=${String(order.id)},transaction_id=${transaction?.id?String(transaction.id):null},status='pending',qr_code=${method.qr_code??null},qr_code_base64=${method.qr_code_base64??null},ticket_url=${method.ticket_url??null},expires_at=NOW()+INTERVAL '30 minutes',updated_at=NOW() WHERE id=${paymentRow.id} RETURNING *`;
  return publicPix(saved);
}
function localStatus(order:any){const p=paymentFrom(order),s=String(p?.status||order?.status||"").toLowerCase();if(s==="approved"||s==="processed")return"approved";if(["cancelled","canceled","expired"].includes(s))return"expired";if(["rejected","failed"].includes(s))return"rejected";return"pending"}
export async function syncPixOrder(orderId:string){
  await ensurePaymentSchema();const order=await mercadoPago(`/v1/orders/${encodeURIComponent(orderId)}`),status=localStatus(order),transaction=paymentFrom(order);
  const [payment]=await sql`UPDATE payments SET status=${status},transaction_id=COALESCE(${transaction?.id?String(transaction.id):null},transaction_id),paid_at=CASE WHEN ${status}='approved' THEN COALESCE(paid_at,NOW()) ELSE paid_at END,updated_at=NOW() WHERE order_id=${orderId} RETURNING *`;
  if(!payment)return{status:"unknown"};
  if(status==="approved")await sql.transaction([
    sql`UPDATE appointments SET payment_status='paid',payment_method='pix',status=CASE WHEN status='scheduled' THEN 'confirmed' ELSE status END,updated_at=NOW() WHERE id=${payment.appointment_id}`,
    sql`INSERT INTO revenues(appointment_id,payment_id,amount_cents,source,payment_method,received_at) VALUES(${payment.appointment_id},${payment.id},${payment.amount_cents},'appointment','pix',NOW()) ON CONFLICT (payment_id) WHERE payment_id IS NOT NULL DO NOTHING`
  ]);
  else if(status==="expired")await sql`UPDATE appointments SET status=CASE WHEN status='scheduled' THEN 'cancelled' ELSE status END,updated_at=NOW() WHERE id=${payment.appointment_id} AND payment_status='pending'`;
  return{status};
}
export function validateMercadoPagoWebhook({signature,requestId,dataId}:{signature:string;requestId:string;dataId:string}){
  const secret=process.env.MERCADOPAGO_WEBHOOK_SECRET;if(!secret||!signature||!requestId||!dataId)return false;
  const parts=Object.fromEntries(signature.split(",").map(p=>{const[k,...v]=p.trim().split("=");return[k,v.join("=")]}));
  if(!parts.ts||!parts.v1)return false;
  const expected=createHmac("sha256",secret).update(`id:${dataId};request-id:${requestId};ts:${parts.ts};`).digest("hex"),received=parts.v1;
  return expected.length===received.length&&timingSafeEqual(Buffer.from(expected),Buffer.from(received));
}
