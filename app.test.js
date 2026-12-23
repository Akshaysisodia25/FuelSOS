import test from 'node:test'
import assert from 'node:assert/strict'
import {handle} from './app.js'
async function request(url,method='GET'){
 const response={
 setHeader(){},
 writeHead(status){this.status=status;return this},
 end(body){this.body=body}
 }
 await handle({method,url},response)
 return response
}
test('simulation boundary',async ()=>{
 assert.deepEqual(JSON.parse((await request('/api/health')).body),{simulation:true})
 assert.equal((await request('/api/dispatch','POST')).status,405)
 assert.equal((await request('/package.json')).status,404)
 assert.equal((await request('/../server.js')).status,404)
})
