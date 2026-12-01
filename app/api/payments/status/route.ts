import { NextResponse } from "next/server";
import { getClientUser } from "@/lib/auth-session";
import { sql } from "@/lib/db";
import { ensurePaymentSchema, syncPixOrder } from "@/lib/mercadopago";
export async function GET(req:Request){
 const client=await getClientUser();if(!client)return NextResponse.json({error:"Não autorizado"},{status:401});
 const orderId=new URL(req.url).searchParams.get("order_id")||"";if(!orderId)return NextResponse.json({error:"Pagamento inválido"},{status:400});
 await ensurePaymentSchema();const [payment]=await sql`SELECT p.status FROM payments p JOIN appointments a ON a.id=p.appointment_id WHERE p.order_id=${orderId} AND a.client_id=${client.id}`;
 if(!payment)return NextResponse.json({error:"Pagamento não encontrado"},{status:404});
 if(payment.status==="approved")return NextResponse.json({status:"approved"});
 try{return NextResponse.json(await syncPixOrder(orderId))}catch(error){console.error(error);return NextResponse.json({status:payment.status||"pending"})}
}
