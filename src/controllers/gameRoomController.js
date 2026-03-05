// number of digits in room code 
const DIGITS = 10000;
// objects to hold all room codes
let rooms = {}

// putting logic for game room creation/joining 

// when user connects to create room, generate 4 digit unique code
// then create and join a room w/ that code
export function createRoom(socket) {
    // create room ID/code
    let code = Math.floor(DIGITS + Math.random()*DIGITS)
    console.log(`Code generated: ${code}`)
    rooms[code] = {users: [socket.id], "code": code}

    // attach socket to room and emit gameData
    socket.join(code)
    socket.emit('create', rooms[code])
    console.log(rooms)
}

export function leaveRoom(socket, data) {
    //console.log(data)
    //remove socket from room
    if (rooms[data] != null) {
        socket.leave(data)
        
        // remove user from users list
        let userList = rooms[data].users
        let idx = userList.indexOf(socket.id)
        if (idx > -1) {
            userList.splice(idx, 1) // del only the user id
        }

        // if last user to leave, del room
        if (userList.length === 0) {
            delete rooms[data]
            return null
        }

        // if room still exists, return updated room info
        return rooms[data]
    } else {
        return null
    }

}

export function joinRoom(socket, data) {
    // data structured = [code, displayName]
    console.log(data)
    // check if room code is valid
    if (rooms[data[0]] !== null) {
        // if valid, join room
        socket.join(data[0])
        rooms[data[0]].users.push(socket.id)
        console.log(rooms)
        // return success + room info
        // emit to all users in the room so they get updated user list etc
        return rooms[data[0]]
    }
    // else return error: invalid room code
    return null
}