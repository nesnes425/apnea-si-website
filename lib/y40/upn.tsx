import React from "react";
import path from "node:path";
import {Document, Page, Text, View, Font, Svg, Path, Rect, renderToBuffer} from "@react-pdf/renderer";
import { paymentQr } from "@/lib/tuition/upn-qr";
import { payload, type Payment } from "./payment";

Font.register({family:"Y40Roboto", src:path.join(process.cwd(),"public/fonts/Roboto-Regular.ttf")});

export async function upnPdf(p: Payment, payer: string) {
  const qr = paymentQr(payload(p, payer));
  const rows = [
    ["Plačnik", payer], ["Prejemnik", p.bank.name + "\n" + p.bank.address + ", " + p.bank.city],
    ["IBAN", p.bank.iban], ["Sklic", p.reference], ["Koda namena", p.bank.purposeCode],
    ["Namen plačila", p.item], ["Celotna prijavnina", p.full],
  ];
  return renderToBuffer(<Document title={p.item}>
    <Page size="A4" style={{fontFamily:"Y40Roboto",padding:46,color:"#24354a",fontSize:11,lineHeight:1.45}}>
      <View style={{flexDirection:"row",justifyContent:"space-between",marginBottom:24}}>
        <View style={{width:350}}>
          <Text style={{fontSize:13,color:"#304a96"}}>APNEA.SI   /   Y-40   /   FEBRUAR 2027</Text>
          <Text style={{fontSize:25,lineHeight:1.3,marginTop:8,marginBottom:8}}>Plačilni nalog UPN</Text>
          <Text style={{fontSize:18,lineHeight:1.3,color:"#304a96"}}>{p.full}</Text>
        </View>
        <View style={{alignItems:"center"}}>
          <Svg width={102} height={102} viewBox="0 0 85 85">
            <Rect x={0} y={0} width={85} height={85} fill="#fff"/>
            <Path d={qr.path} fill="#000"/>
          </Svg>
          <Text style={{fontSize:9}}>UPN QR za celotni znesek</Text>
        </View>
      </View>
      {rows.map(([k,v])=><View key={k} style={{flexDirection:"row",paddingVertical:10,borderBottomWidth:0.5,borderBottomColor:"#dce3eb"}}>
        <Text style={{width:144,color:"#50647c"}}>{k}</Text><Text style={{flex:1}}>{v}</Text>
      </View>)}
      <View style={{padding:16,backgroundColor:"#eef5fb",marginTop:24}}>
        <Text style={{fontSize:15,marginBottom:8}}>Plačilo v celoti ali v dveh obrokih</Text>
        <Text>Prijava je potrjena po prejemu akontacije v višini {p.half} ali celotne prijavnine v višini {p.full}.</Text>
        <Text style={{marginTop:8}}>Za plačilo v dveh obrokih po skeniranju kode QR znesek pred vsako potrditvijo spremenite na {p.half}. Pri obeh nakazilih uporabite isti sklic. Drugi obrok poravnajte najkasneje do 22. januarja 2027.</Text>
      </View>
      <Text style={{marginTop:24}}>Za vprašanja smo vam na voljo na info@apnea.si.</Text>
    </Page>
  </Document>);
}
