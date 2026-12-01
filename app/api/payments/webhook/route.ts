import { NextResponse } from "next/server";
import { syncPixOrder,validateMercadoPagoWebhook } from "@/lib/mercadopago";
export async function POST(req:Request){
 const url=new URL(req.url),body=await req.json().catch(()=>({})),dataId=String(url.searchParams.get("data.id")||body?.data?.id||"");
 if(!validateMercadoPagoWebhook({signature:req.headers.get("x-signature")||"",requestId:req.headers.get("x-request-id")||"",dataId}))return NextResponse.json({error:"Assinatura inválida"},{status:401});
 try{await syncPixOrder(dataId)}catch(error){console.error(error)}
 return NextResponse.json({received:true});
}
