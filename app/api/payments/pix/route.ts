import { NextResponse } from "next/server";
import { getClientUser } from "@/lib/auth-session";
import { sql } from "@/lib/db";
import { createPixOrder } from "@/lib/mercadopago";
export async function POST(req:Request){
 const client=await getClientUser();if(!client)return NextResponse.json({error:"Entre na sua conta para pagar."},{status:401});
 try{const body=await req.json(),appointmentId=Number(body.appointment_id),email=String(body.email||client.email||"").trim().toLowerCase();
  if(!Number.isInteger(appointmentId)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:"Informe um e-mail válido para gerar o Pix."},{status:400});
  const [appointment]=await sql`SELECT id,price_cents,status,payment_status FROM appointments WHERE id=${appointmentId} AND client_id=${client.id} LIMIT 1`;
  if(!appointment||!["scheduled","confirmed"].includes(appointment.status))return NextResponse.json({error:"Agendamento não encontrado."},{status:404});
  if(appointment.payment_status==="paid")return NextResponse.json({status:"approved"});
  if(!client.email)await sql`UPDATE clients SET email=${email},updated_at=NOW() WHERE id=${client.id}`;
  return NextResponse.json(await createPixOrder({appointmentId,amountCents:appointment.price_cents,email}),{status:201});
 }catch(error){console.error(error);return NextResponse.json({error:error instanceof Error?error.message:"Não foi possível gerar o Pix."},{status:502})}
}
