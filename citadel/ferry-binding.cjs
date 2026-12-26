'use strict'
// Test-only STUN Binding responder (RFC 8489 §14.2). Receives only loopback
// traffic, returns the observed socket address and does not forward packets.
// No browser flags, candidate rewriting or changes to the shipping runtime.
const dgram=require('node:dgram')
const {once}=require('node:events')
async function localBinding(){
 const socket=dgram.createSocket('udp4')
 const cookie=0x2112a442
 let hits=0
 socket.on('message',(request,peer)=>{
  if(peer.address!=='127.0.0.1'||request.length<20||request.length>1024||
     request.readUInt16BE()!==1||request.readUInt16BE(2)!==request.length-20||
     request.readUInt32BE(4)!==cookie)return
  const response=Buffer.alloc(32)
  response.writeUInt16BE(0x0101)
  response.writeUInt16BE(12,2)
  request.copy(response,4,4,20)
  response.writeUInt16BE(0x0020,20)
  response.writeUInt16BE(8,22)
  response[25]=1
  response.writeUInt16BE(peer.port^(cookie>>>16),26)
  response.writeUInt32BE((0x7f000001^cookie)>>>0,28)
  hits++
  socket.send(response,peer.port,peer.address)
 })
 socket.bind(0,'127.0.0.1')
 await once(socket,'listening')
 socket.unref()
 return {
  async enter(page){
   await page.locator('#together details summary').click()
   await page.getByLabel('伺服器網址').fill('stun:127.0.0.1:'+socket.address().port)
  },
  get hits(){return hits},
  close(){socket.close()}
 }
}
module.exports=localBinding
