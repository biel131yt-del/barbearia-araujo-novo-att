import { NextResponse } from "next/server";
import { getClientUser } from "@/lib/auth-session";
import { sql } from "@/lib/db";
import { createPixOrder } from "@/lib/mercadopago";
export async function POST(req:Request){
 const client=await getClientUser();if(!client)return NextResponse.json({error:"Entre na sua conta para pagar."},{status:401});
 let appointmentId=0;
 try{const body=await req.json();appointmentId=Number(body.appointment_id);const email=String(body.email||client.email||"").trim().toLowerCase();
  if(!Number.isInteger(appointmentId)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:"Informe um e-mail válido para gerar o Pix."},{status:400});
  const [appointment]=await sql`SELECT id,price_cents,status,payment_status,payment_method FROM appointments WHERE id=${appointmentId} AND client_id=${client.id} LIMIT 1`;
  if(!appointment||!["scheduled","confirmed"].includes(appointment.status))return NextResponse.json({error:"Agendamento não encontrado."},{status:404});
  if(appointment.payment_status==="paid")return NextResponse.json({status:"approved"});
  if(appointment.payment_method==="on_site")return NextResponse.json({error:"Este horário já está reservado para pagamento no local."},{status:409});
  if(!client.email)await sql`UPDATE clients SET email=${email},updated_at=NOW() WHERE id=${client.id}`;
  return NextResponse.json(await createPixOrder({appointmentId,amountCents:appointment.price_cents,email}),{status:201});
 }catch(error){
  console.error(error);
  if(appointmentId>0)await sql`
    UPDATE appointments a SET status='cancelled',cancelled_at=NOW(),updated_at=NOW()
    WHERE a.id=${appointmentId} AND a.client_id=${client.id}
      AND a.payment_method IS DISTINCT FROM 'on_site'
      AND a.status='scheduled' AND a.payment_status='pending'
      AND NOT EXISTS(SELECT 1 FROM payments p WHERE p.appointment_id=a.id AND p.order_id IS NOT NULL)
  `.catch(()=>{});
  return NextResponse.json({error:error instanceof Error?error.message:"Não foi possível gerar o Pix."},{status:502});
 }
}
