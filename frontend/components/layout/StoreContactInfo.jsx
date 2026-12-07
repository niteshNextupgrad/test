'use client';
import {useEffect,useState} from 'react';
import {getPublicStoreSettings} from '@/services/api';
export default function StoreContactInfo(){const [settings,setSettings]=useState(null);useEffect(()=>{getPublicStoreSettings().then(r=>{if(r?.success)setSettings(r.data);}).catch(()=>{});},[]);if(!settings?.supportEmail&&!settings?.supportPhone)return null;return <div className="mt-4 space-y-2 text-xs text-white/65">{settings.supportEmail&&<p><a className="hover:text-white" href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a></p>}{settings.supportPhone&&<p><a className="hover:text-white" href={`tel:${settings.supportPhone}`}>{settings.supportPhone}</a></p>}</div>}
