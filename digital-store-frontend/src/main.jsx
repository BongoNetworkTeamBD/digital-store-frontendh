import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom'
import { api, setToken, loadToken } from './api'

function useAuth(){
  const [user, setUser] = React.useState(null)
  React.useEffect(()=>{
    loadToken()
    api.get('/me').then(r=>setUser(r.data)).catch(()=>setUser(null))
  },[])
  return { user, setUser }
}

function Layout({children, user}){
  return (
    <div style={{maxWidth:960, margin:'0 auto', padding:16}}>
      <header style={{display:'flex', gap:12, alignItems:'center', justifyContent:'space-between'}}>
        <div><Link to="/">🛍️ Digital Store</Link></div>
        <nav style={{display:'flex', gap:12}}>
          <Link to="/products">Products</Link>
          {user && <Link to="/orders">Orders</Link>}
          {user && <Link to="/wallet">Wallet</Link>}
          {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
          {!user ? <Link to="/login">Login</Link> : <Link to="/logout">Logout</Link>}
        </nav>
      </header>
      <hr/>
      <main>{children}</main>
    </div>
  )
}

function Login({setUser}){
  const nav = useNavigate()
  const [email,setEmail] = React.useState('user@example.com')
  const [password,setPassword] = React.useState('password')
  return (
    <div>
      <h2>Login</h2>
      <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} /><br/>
      <input placeholder="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} /><br/>
      <button onClick={async ()=>{
        const r = await api.post('/login', {email,password})
        setToken(r.data.token)
        const me = await api.get('/me'); setUser(me.data); nav('/')
      }}>Login</button>
      <p>Or <Link to="/register">Register</Link></p>
    </div>
  )
}

function Register({setUser}){
  const nav = useNavigate()
  const [name,setName] = React.useState('New User')
  const [email,setEmail] = React.useState('new@user.com')
  const [password,setPassword] = React.useState('password')
  return (
    <div>
      <h2>Register</h2>
      <input placeholder="name" value={name} onChange={e=>setName(e.target.value)} /><br/>
      <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} /><br/>
      <input placeholder="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} /><br/>
      <button onClick={async ()=>{
        const r = await api.post('/register', {name,email,password})
        setToken(r.data.token)
        const me = await api.get('/me'); setUser(me.data); nav('/')
      }}>Create account</button>
    </div>
  )
}

function Products(){
  const [items,setItems] = React.useState([])
  React.useEffect(()=>{ api.get('/products').then(r=>setItems(r.data)) },[])
  return (
    <div>
      <h2>Products</h2>
      <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))', gap:12}}>
        {items.map(p=>(
          <div key={p.id} style={{border:'1px solid #ddd', padding:12, borderRadius:8}}>
            <h4>{p.name}</h4>
            <p>${p.price} · Stock: {p.stock ?? 0}</p>
            <Link to={`/products/${p.id}`}>View</Link>
          </div>
        ))}
      </div>
    </div>
  )
}

function ProductDetail({user}){
  const nav = useNavigate()
  const [item,setItem] = React.useState(null)
  const [coupon,setCoupon] = React.useState('')
  const [saving,setSaving] = React.useState(false)
  const id = window.location.pathname.split('/').pop()
  React.useEffect(()=>{ api.get('/products/'+id).then(r=>setItem(r.data)) },[id])
  if(!item) return <div>Loading...</div>
  return (
    <div>
      <h2>{item.name}</h2>
      <p>{item.description}</p>
      <p>Price: ${item.price} · Stock: {item.stock ?? 0}</p>
      <input placeholder="Coupon code (optional)" value={coupon} onChange={e=>setCoupon(e.target.value)} /><br/>
      <button disabled={saving} onClick={async ()=>{
        if(!user){ nav('/login'); return }
        setSaving(true)
        try{
          const r = await api.post('/orders', {product_id: item.id, coupon_code: coupon || undefined})
          alert('Order placed! Check your email.')
          nav('/orders')
        } catch(e){
          alert(e?.response?.data?.message || 'Error')
        } finally { setSaving(false) }
      }}>Buy Now</button>
    </div>
  )
}

function Orders(){
  const [items,setItems] = React.useState([])
  React.useEffect(()=>{ api.get('/orders').then(r=>setItems(r.data)) },[])
  return (
    <div>
      <h2>My Orders</h2>
      <ul>
        {items.map(o=>(<li key={o.id}>{o.product?.name} · ${o.amount} · {o.status}</li>))}
      </ul>
    </div>
  )
}

function Wallet(){
  const [amount,setAmount] = React.useState(10)
  const [tx,setTx] = React.useState([])
  React.useEffect(()=>{ api.get('/wallet/transactions').then(r=>setTx(r.data)) },[])
  return (
    <div>
      <h2>Wallet</h2>
      <input type="number" value={amount} onChange={e=>setAmount(+e.target.value)} />
      <button onClick={async ()=>{
        const r = await api.post('/wallet/add', {amount})
        alert('Added! New balance: ' + r.data.balance)
      }}>Add Money (Mock)</button>
      <h3>Transactions</h3>
      <ul>{tx.map(t=>(<li key={t.id}>{t.type} · ${t.amount}</li>))}</ul>
    </div>
  )
}

function Admin(){
  return (
    <div>
      <h2>Admin</h2>
      <ul>
        <li><Link to="products">Products</Link></li>
        <li><Link to="coupons">Coupons</Link></li>
      </ul>
      <Routes>
        <Route path="products" element={<AdminProducts/>} />
        <Route path="coupons" element={<AdminCoupons/>} />
      </Routes>
    </div>
  )
}

function AdminProducts(){
  const [items,setItems] = React.useState([])
  const [form,setForm] = React.useState({name:'New Item', price:5, description:'', category:'AI'})
  const [keys,setKeys] = React.useState('CODE-1\nCODE-2')
  const refresh = ()=> api.get('/products').then(r=>setItems(r.data))
  React.useEffect(refresh,[])
  return (
    <div>
      <h3>Manage Products</h3>
      <div>
        <input placeholder="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} />
        <input placeholder="price" type="number" value={form.price} onChange={e=>setForm({...form,price:+e.target.value})} />
        <input placeholder="category" value={form.category} onChange={e=>setForm({...form,category:e.target.value})} />
        <input placeholder="description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} />
        <button onClick={async ()=>{ await api.post('/products', form); refresh(); }}>Add</button>
      </div>
      <ul>
        {items.map(p=>(
          <li key={p.id}>
            {p.name} · ${p.price} · Stock: {p.stock ?? 0}
            <details>
              <summary>Import Keys</summary>
              <textarea rows="4" cols="40" value={keys} onChange={e=>setKeys(e.target.value)}></textarea><br/>
              <button onClick={async ()=>{
                const arr = keys.split('\n').map(s=>s.trim()).filter(Boolean)
                await api.post(`/products/${p.id}/keys/import`, {keys: arr})
                alert('Imported')
                refresh()
              }}>Import</button>
            </details>
          </li>
        ))}
      </ul>
    </div>
  )
}

function AdminCoupons(){
  const [items,setItems] = React.useState([])
  const [form,setForm] = React.useState({code:'NEW10', type:'percent', value:10})
  const refresh = ()=> api.get('/coupons').then(r=>setItems(r.data))
  React.useEffect(refresh,[])
  return (
    <div>
      <h3>Manage Coupons</h3>
      <div>
        <input placeholder="code" value={form.code} onChange={e=>setForm({...form,code:e.target.value})} />
        <select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
          <option value="percent">percent</option>
          <option value="fixed">fixed</option>
        </select>
        <input placeholder="value" type="number" value={form.value} onChange={e=>setForm({...form,value:+e.target.value})} />
        <button onClick={async ()=>{ await api.post('/coupons', form); refresh(); }}>Add</button>
      </div>
      <ul>
        {items.map(c=>(<li key={c.id}>{c.code} · {c.type} {c.value}</li>))}
      </ul>
    </div>
  )
}

function App(){
  const {user,setUser} = useAuth()
  return (
    <BrowserRouter>
      <Layout user={user}>
        <Routes>
          <Route path="/" element={<Navigate to="/products" />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail user={user} />} />
          <Route path="/orders" element={user ? <Orders/> : <Navigate to="/login" />} />
          <Route path="/wallet" element={user ? <Wallet/> : <Navigate to="/login" />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route path="/logout" element={<Logout setUser={setUser} />} />
          <Route path="/admin/*" element={user?.role==='admin' ? <Admin/> : <Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

function Logout({setUser}){
  React.useEffect(()=>{
    api.post('/logout').finally(()=>{ setToken(null); setUser(null); window.location.href='/' })
  },[])
  return <div>Logging out…</div>
}

createRoot(document.getElementById('root')).render(<App/>)
