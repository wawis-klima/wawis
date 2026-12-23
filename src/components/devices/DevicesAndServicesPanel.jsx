import React,{Suspense} from 'react';
import {lazy} from '../../modules/lazy-safe.jsx';
const DevicesPanel=lazy(()=>import('./DevicesPanel.jsx'));
const ServiceAdminPanel=lazy(()=>import('../../mobile791/components/devices/ServiceAdminPanel.jsx'));

export const DEVICES_CATALOG_SECTION='devices_catalog';

export default function DevicesAndServicesPanel({
 supabase,isAdmin,userId,section='',onSectionChange=null,openServiceRequest=null,onRequestPlanned=null,...deviceProps
}) {
 // 15.51: moduł „Serwisy” otwiera się na przeglądach (lista „Po SMS”); katalog urządzeń jest drugą zakładką i otwiera się
 // sam z wyszukiwarki i z Centrum 360. Zakładka = pozycja nawigacji aplikacji, więc zgłoszenie klienta (14.21) zawsze
 // trafia na „Przeglądy serwisowe”.
 const tab=section===DEVICES_CATALOG_SECTION?'catalog':'services';
 if(!isAdmin)return null;
 return <div className="desktopModuleShell">
   <div className="card premiumCard" style={{display:'flex',flexWrap:'wrap',gap:8,padding:12,marginBottom:10}}>
     <button className={tab==='services'?'btn primary':'btn secondary'} onClick={()=>onSectionChange?.('devices')}>Przeglądy serwisowe</button>
     <button className={tab==='catalog'?'btn primary':'btn secondary'} onClick={()=>onSectionChange?.(DEVICES_CATALOG_SECTION)}>Katalog urządzeń</button>
   </div>
   <Suspense fallback={<div className="card">Otwieram moduł urządzeń…</div>}>
     {tab==='catalog' ?
       <DevicesPanel {...deviceProps} supabase={supabase} isAdmin={isAdmin} userId={userId}/>
       : <ServiceAdminPanel key={userId||'admin'} supabase={supabase} isAdmin={isAdmin} allowQrOverride
          userId={userId} openCustomerRequest={openServiceRequest} onRequestPlanned={onRequestPlanned}/>}
   </Suspense>
 </div>;
}
