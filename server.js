import { Server } from '@hocuspocus/server'

const server = Server.configure({

    port: 1234,

    onConnect() {
        console.log('Client connected')
    },
})

server.listen()

console.log(
    'Hocuspocus running on ws://127.0.0.1:1234'
)
