"use client";
import { useState } from "react";
import { Globe2, ChevronDown } from "lucide-react";
export default function LanguageMenu({locale}:{locale:string}) { const [open,setOpen]=useState(false); const labels={sq:"Shqip",en:"English",de:"Deutsch"}; return <div className="language"><button onClick={()=>setOpen(!open)} aria-label="Select language"><Globe2 size={16}/><span>{locale.toUpperCase()}</span><ChevronDown size={13}/></button>{open&&<div className="language-pop">{Object.entries(labels).map(([key,name])=><button key={key} onClick={()=>{document.cookie=`wb-locale=${key}; path=/; max-age=31536000`;window.location.assign(`/?language=${key}#home`)}}>{name}{key===locale?" ✓":""}</button>)}</div>}</div>; }
