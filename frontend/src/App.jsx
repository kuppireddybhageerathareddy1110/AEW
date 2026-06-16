import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Bot, Database, FileText, Code2, Workflow, BarChart3} from 'lucide-react';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8080';
const providers = {
  openai: ['gpt-4o-mini', 'gpt-4o'],
  gemini: ['gemini-1.5-flash', 'gemini-1.5-pro'],
  groq: ['llama-3.1-70b-versatile', 'mixtral-8x7b-32768'],
  anthropic: ['claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307'],
  ollama: ['llama3.1', 'mistral']
};
const modules = [
  {id:'chat', label:'RAG Chat', icon:Bot, endpoint:'/api/chat/ask', field:'question', placeholder:'Ask about uploaded company documents...'},
  {id:'sql', label:'SQL Agent', icon:Database, endpoint:'/api/sql/query', field:'question', placeholder:'Top products by revenue this quarter'},
  {id:'meeting', label:'Meeting', icon:FileText, endpoint:'/api/meetings/summarize', field:'transcript', placeholder:'Paste transcript...'},
  {id:'resume', label:'Resume', icon:FileText, endpoint:'/api/resume/screen', field:'resumeText', placeholder:'Paste resume text...', extra:{jobDescription:'Senior Java Spring Boot AI Engineer'}},
  {id:'review', label:'Code Review', icon:Code2, endpoint:'/api/pr/review', field:'diff', placeholder:'Paste PR diff...'},
  {id:'research', label:'Research', icon:Bot, endpoint:'/api/research/run', field:'topic', placeholder:'Research cloud migration cost optimization'},
  {id:'workflow', label:'Workflow', icon:Workflow, endpoint:'/api/workflow/run', field:'goal', placeholder:'Generate sales report and email manager'}
];

function App(){
  const [provider,setProvider]=useState('openai');
  const [model,setModel]=useState(providers.openai[0]);
  const [active,setActive]=useState(modules[0]);
  const [input,setInput]=useState('');
  const [loading,setLoading]=useState(false);
  const [response,setResponse]=useState('');
  const [metrics,setMetrics]=useState(null);
  function switchProvider(p){setProvider(p);setModel(providers[p][0]);}
  async function run(){
    setLoading(true); setResponse('');
    const body = {provider, model, [active.field]: input, ...(active.extra||{})};
    try{
      const res = await fetch(API + active.endpoint, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
      const data = await res.json();
      setResponse(JSON.stringify(data,null,2));
    }catch(e){setResponse(String(e));} finally{setLoading(false);}
  }
  async function loadMetrics(){ const r=await fetch(API+'/api/dashboard/metrics'); setMetrics(await r.json()); }
  return <div className="app">
    <aside>
      <h1>AEW</h1><p>AI Enterprise Workspace</p>
      {modules.map(m=>{const Icon=m.icon; return <button key={m.id} className={active.id===m.id?'active':''} onClick={()=>setActive(m)}><Icon size={18}/>{m.label}</button>})}
      <button onClick={loadMetrics}><BarChart3 size={18}/>Dashboard</button>
    </aside>
    <main>
      <section className="hero"><h2>{active.label}</h2><span>Multi-model router: OpenAI / Gemini / Groq / Anthropic / Ollama</span></section>
      <div className="router">
        <label>Provider<select value={provider} onChange={e=>switchProvider(e.target.value)}>{Object.keys(providers).map(p=><option key={p}>{p}</option>)}</select></label>
        <label>Model<select value={model} onChange={e=>setModel(e.target.value)}>{providers[provider].map(m=><option key={m}>{m}</option>)}</select></label>
      </div>
      <textarea value={input} onChange={e=>setInput(e.target.value)} placeholder={active.placeholder}/>
      <button className="run" disabled={loading || !input.trim()} onClick={run}>{loading?'Running...':'Run AI Module'}</button>
      {metrics && <pre>{JSON.stringify(metrics,null,2)}</pre>}
      <pre>{response}</pre>
    </main>
  </div>
}
createRoot(document.getElementById('root')).render(<App/>);
