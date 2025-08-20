import axios from 'axios'
export const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api'
})
export function setToken(token){
  if(token){
    api.defaults.headers.common['Authorization'] = 'Bearer ' + token
    localStorage.setItem('token', token)
  } else {
    delete api.defaults.headers.common['Authorization']
    localStorage.removeItem('token')
  }
}
export function loadToken(){
  const t = localStorage.getItem('token')
  if(t) setToken(t)
}
