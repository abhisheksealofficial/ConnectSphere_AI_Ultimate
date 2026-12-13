import { Meeting } from "../models/meeting.model.js";
import { User } from "../models/user.model.js";
import { Server } from "socket.io"


let connections = Object.create(null)
const tools = new Map();
const whiteboards = new Map();

const getWhiteboard = (room) => {
    if (!whiteboards.has(room)) {
        whiteboards.set(room, {
            open: false,
            locked: false,
            items: [],
            redo: []
        });
    }

    return whiteboards.get(room);
};

const publishWhiteboard = (io, room) => {
    const board = getWhiteboard(room);

    const data = {
        open: board.open,
        locked: board.locked,
        items: board.items
    };

    for (const id of connections[room] || []) {
        io.to(id).emit("whiteboard-state", data);
    }
};
let messages = Object.create(null)
let timeOnline = {}
const meetingOwners = Object.create(null);
const activeHosts = Object.create(null);
const socketUsers = Object.create(null);
const waiting = new Map();
const blockedUsers = new Map();
const raisedHands = new Map();

const publishRaisedHands = (io, room) => {
    const hands = [...(raisedHands.get(room) || [])];

    for (const id of connections[room] || []) {
        io.to(id).emit("raised-hands", hands);
    }
};
const publishQueue = (io, room) => {

    const queue = [
        ...(waiting.get(room)?.values() || [])
    ];

    const hostSocketId = activeHosts[room];

    if (
        hostSocketId &&
        connections[room]?.includes(hostSocketId)
    ) {
        io.to(hostSocketId).emit(
            "waiting-queue",
            queue
        );
    }

};

const publishHost = (io, room) => {

    const hostSocketId = activeHosts[room] || null;

    (connections[room] || []).forEach(id => {

        io.to(id).emit(
            "meeting-host",
            hostSocketId
        );

    });

};
const participantNames = Object.create(null);

const publishParticipants = (io, room) => {
    const participants = (connections[room] || []).map(id => ({
        id: id,
        name: participantNames[id] || "Guest"
    }));

    (connections[room] || []).forEach(id => {
        io.to(id).emit("meeting-participants", participants);
    });
};

export const connectToSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true
        }
    });


    io.on("connection", (socket) => {

        console.log("SOMETHING CONNECTED")
        let requestedRoom = null;
let verifying = false;

const enter = (path, id) => {

    if (!connections[path]) {
        connections[path] = [];
    }

    if (connections[path].includes(id)) return;

    connections[path].push(id);

    timeOnline[id] = new Date();

    io.to(id).emit("meeting-admitted");

    publishHost(io, path);
publishParticipants(io, path);
publishWhiteboard(io, path);
publishRaisedHands(io, path);

    for (const member of connections[path]) {
        io.to(member).emit(
            "user-joined",
            id,
            connections[path]
        );
    }

    for (const message of messages[path] || []) {
        io.to(id).emit(
            "chat-message",
            message.data,
            message.sender,
            message["socket-id-sender"]
        );
    }

    publishQueue(io, path);
};

        socket.on("join-call", async (path, username, token) => {
            if (requestedRoom || verifying) return;

verifying = true;

    try {

        if (
            typeof path !== "string" ||
            !/^\/[a-zA-Z0-9_-]{3,80}$/.test(path)
        ) {
            socket.emit("meeting-error", "Invalid meeting code");
            return;
        }

        const meetingCode = path.replace(/^\//, "");

        const meeting = await Meeting.findOne({
            meetingCode
        });

        if (!meeting) {
            socket.emit("meeting-error", "Meeting not found");
            return;
        }

        const user =
            typeof token === "string" && token
                ? await User.findOne({ token })
                : null;

        if (!socket.connected) return;

        socketUsers[socket.id] =
            user ? user._id.toString() : null;
if (
    socketUsers[socket.id] &&
    blockedUsers.get(path)?.has(socketUsers[socket.id])
) {
    socket.emit(
        "meeting-error",
        "You have been blocked from this meeting."
    );

    socket.disconnect(true);
    return;
}
       meetingOwners[path] =
    meeting.hostId?.toString();
    console.log("Meeting Code:", meetingCode);
console.log("Token Received:", Boolean(token));
console.log("Registered Host ID:", meetingOwners[path]);
console.log("Joining User ID:", socketUsers[socket.id]);
console.log(
    "Is Host:",
    socketUsers[socket.id] === meetingOwners[path]
);

if (!meetingOwners[path]) {
    socket.emit(
        "meeting-error",
        "Meeting has no registered host"
    );
    return;
}
    } catch (error) {

        console.error(error);

        socket.emit(
            "meeting-error",
            "Unable to verify meeting"
        );

        return;

    }

    participantNames[socket.id] =
        String(username || "Guest").trim().slice(0, 80)
        || "Guest";

           requestedRoom = path;

const isMeetingOwner =
    Boolean(socketUsers[socket.id]) &&
    socketUsers[socket.id] === meetingOwners[path];

const hasActiveHost =
    Boolean(activeHosts[path]) &&
    Boolean(
        connections[path]?.includes(activeHosts[path])
    );

if (isMeetingOwner && !hasActiveHost) {

    // Only the registered creator becomes host

    activeHosts[path] = socket.id;

    enter(path, socket.id);

} else {

    // Everyone else must wait for permission

    if (!waiting.has(path)) {
        waiting.set(path, new Map());
    }

    waiting.get(path).set(socket.id, {
        id: socket.id,
        name: participantNames[socket.id]
    });

    socket.emit("meeting-waiting");

    publishQueue(io, path);

    console.log(
        "Waiting for host approval:",
        participantNames[socket.id]
    );

}

});
socket.on("host-control", ({ targetId, action } = {}) => {

    const room = requestedRoom;

    // Verify host permission
    if (
        !room ||
        !meetingOwners[room] ||
        activeHosts[room] !== socket.id ||
        !connections[room]?.includes(socket.id)
    ) {
        return;
    }

    // Verify participant
    if (
        typeof targetId !== "string" ||
        targetId === socket.id ||
        !connections[room]?.includes(targetId) ||
        targetId === activeHosts[room]
    ) {
        return;
    }

    const targetSocket = io.sockets.sockets.get(targetId);

    if (!targetSocket) return;

    switch (action) {

        case "mute":

            targetSocket.emit("host-muted");
            break;

        case "camera-off":

            targetSocket.emit("host-camera-off");
            break;

        case "request-screen":

            targetSocket.emit("host-request-screen");
            break;

        case "kick":

            targetSocket.emit("host-removed");
            targetSocket.disconnect(true);
            break;

        case "block":

            const userId = socketUsers[targetId];

            if (!userId) {
                socket.emit(
                    "host-control-error",
                    "Anonymous guests cannot be reliably blocked."
                );
                return;
            }

            if (!blockedUsers.has(room)) {
                blockedUsers.set(room, new Set());
            }

            blockedUsers.get(room).add(userId);

            // Remove all connections belonging to this account
            for (const id of [...connections[room]]) {

                if (socketUsers[id] === userId) {

                    const member = io.sockets.sockets.get(id);

                    member?.emit("host-blocked");
                    member?.disconnect(true);

                }

            }

            // Remove pending requests from the blocked account
            const queue = waiting.get(room);

            if (queue) {

                for (const id of [...queue.keys()]) {

                    if (socketUsers[id] === userId) {

                        const member = io.sockets.sockets.get(id);

                        queue.delete(id);
                        member?.emit("host-blocked");
                        member?.disconnect(true);

                    }

                }

            }

            publishQueue(io, room);
            break;

    }

});
socket.on("waiting-decision", (id, admit) => {

    const room = requestedRoom;

    if (
        !room ||
        activeHosts[room] !== socket.id ||
        !connections[room]?.includes(socket.id) ||
        typeof id !== "string" ||
        typeof admit !== "boolean"
    ) {
        return;
    }

    const queue = waiting.get(room);

    if (!queue?.has(id)) return;

    queue.delete(id);

    if (!queue.size) {
        waiting.delete(room);
    }

    const participantSocket =
        io.sockets.sockets.get(id);

    if (participantSocket?.connected) {

        if (admit) {

            enter(room, id);

        } else {

            participantSocket.emit("meeting-denied");

        }

    }

    publishQueue(io, room);

});
socket.on("disconnect", () => {

    const queue = waiting.get(requestedRoom);

    if (queue?.delete(socket.id)) {

        if (!queue.size) {
            waiting.delete(requestedRoom);
        }

        publishQueue(io, requestedRoom);
    }

    if (!connections[requestedRoom]?.includes(socket.id)) {
        delete socketUsers[socket.id];
        delete participantNames[socket.id];
    }

    delete timeOnline[socket.id];
});

        const roomOf = () => Object.keys(connections).find(k=>connections[k].includes(socket.id));
        socket.on("whiteboard-action", (action) => {

    const room = roomOf();

    if (!room || !action) return;

    const board = getWhiteboard(room);

    const isHost =
    activeHosts[room] === socket.id;
    const canEdit = isHost || !board.locked;

    switch (action.type) {

        case "open":
            if (!isHost) return;
            board.open = true;
            break;

        case "close":
            if (!isHost) return;
            board.open = false;
            break;

        case "lock":
            if (!isHost) return;
            board.locked = !board.locked;
            break;

        case "draw": {
            if (!board.open || !canEdit) return;

            const item = action.data;

            const validTools = [
                "pen", "eraser", "line",
                "rect", "circle", "text", "note"
            ];

            if (!item || !validTools.includes(item.tool)) return;

            if (
                !Array.isArray(item.points) ||
                item.points.length < 1 ||
                item.points.length > 5000 ||
                !item.points.every(p =>
                    p &&
                    Number.isFinite(p.x) &&
                    Number.isFinite(p.y) &&
                    p.x >= 0 && p.x <= 1 &&
                    p.y >= 0 && p.y <= 1
                )
            ) return;

            if (
                !Number.isFinite(item.width) ||
                item.width < 1 ||
                item.width > 40 ||
                !/^#[0-9a-f]{6}$/i.test(item.color)
            ) return;

            if (board.items.length >= 2000) return;

            board.items.push({
                tool: item.tool,
                points: item.points.map(p => ({
                    x: p.x,
                    y: p.y
                })),
                color: item.color,
                width: item.width,
                text: String(item.text || "").slice(0, 500),
                owner: socket.id
            });

            board.redo = [];
            break;
        }

        case "undo": {
            if (!board.open || !canEdit) return;

            const index = board.items.findLastIndex(
                item => isHost || item.owner === socket.id
            );

            if (index < 0) return;

            const [item] = board.items.splice(index, 1);

            board.redo.push({ item, index });
            break;
        }

        case "redo": {
            if (!board.open || !canEdit) return;

            const index = board.redo.findLastIndex(
                entry => isHost ||
                    entry.item.owner === socket.id
            );

            if (index < 0) return;

            const [entry] = board.redo.splice(index, 1);

            board.items.splice(entry.index, 0, entry.item);
            break;
        }

        case "clear":
            if (!isHost || !board.open) return;

            board.items = [];
            board.redo = [];
            break;

        default:
            return;
    }

    publishWhiteboard(io, room);

});

socket.on("whiteboard-get", () => {
    const room = roomOf();

    if (room) {
        publishWhiteboard(io, room);
    }
});
        socket.on("toggle-hand", () => {

    const room = roomOf();

    if (!room) return;

    if (!raisedHands.has(room)) {
        raisedHands.set(room, new Set());
    }

    const hands = raisedHands.get(room);

    if (hands.has(socket.id)) {
        hands.delete(socket.id);
    } else {
        hands.add(socket.id);
    }

    publishRaisedHands(io, room);

});
        const state = k => {if(!tools.has(k)) tools.set(k,{lines:[],poll:null,votes:new Map(),members:new Map()});return tools.get(k)};
        const publish = k => {const t=state(k);const data={lines:t.lines,poll:t.poll?{...t.poll,counts:t.poll.options.map((_,i)=>[...t.votes.values()].filter(v=>v===i).length)}:null,members:[...t.members.values()]};for(const id of connections[k]||[])io.to(id).emit('tools-state',data)};
        socket.on('tools-get',name=>{const k=roomOf();if(!k)return;const t=state(k);if(!t.members.has(socket.id))t.members.set(socket.id,{id:socket.id,name:String(name||'Guest').slice(0,80),joined:new Date().toISOString(),left:null});publish(k)});
        socket.on('tools-action',a=>{const k=roomOf();if(!k||!a)return;const t=state(k),d=a.data;if(a.type==='line'&&Array.isArray(d)&&d.length===4&&d.every(x=>typeof x==='number'&&x>=0&&x<=1)){if(t.lines.length<2000)t.lines.push(d)}else if(a.type==='clear'){t.lines=[]}else if(a.type==='poll'&&typeof d?.question==='string'&&d.question.trim()&&Array.isArray(d.options)&&d.options.length>=2&&d.options.length<=8&&d.options.every(x=>typeof x==='string'&&x.length<=100)){t.poll={question:d.question.slice(0,200),options:d.options};t.votes.clear()}else if(a.type==='vote'&&t.poll&&Number.isInteger(d)&&d>=0&&d<t.poll.options.length){t.votes.set(socket.id,d)}else return;publish(k)});
        socket.on('disconnect',()=>{const k=roomOf();if(!k)return;const t=tools.get(k);if(t?.members.has(socket.id)){t.members.get(socket.id).left=new Date().toISOString();publish(k)}if(connections[k].length<=1)tools.delete(k)});
        socket.on("reaction", emoji => {

    const room = roomOf();

    if (!room) return;

    const allowedEmojis = [
        "💖", "👍", "🎉", "👏",
        "😂", "😮", "😢", "🤔", "👎"
    ];

    if (!allowedEmojis.includes(emoji)) return;

    const reaction = {
        id: `${socket.id}-${Date.now()}-${Math.random()}`,
        emoji: emoji,
        sender: participantNames[socket.id] || "Guest",
        socketId: socket.id
    };

    for (const id of connections[room] || []) {

        io.to(id).emit("reaction", reaction);

    }

});
        socket.on("signal", (toId, message) => {
            if(!Object.values(connections).some(ids=>ids.includes(socket.id)&&ids.includes(toId))) return;
            io.to(toId).emit("signal", socket.id, message);
        })

        socket.on("chat-message", (data, sender) => {

            const [matchingRoom, found] = Object.entries(connections)
                .reduce(([room, isFound], [roomKey, roomValue]) => {


                    if (!isFound && roomValue.includes(socket.id)) {
                        return [roomKey, true];
                    }

                    return [room, isFound];

                }, ['', false]);

            if (found === true) {
                if (messages[matchingRoom] === undefined) {
                    messages[matchingRoom] = []
                }

                messages[matchingRoom].push({ 'sender': sender, "data": data, "socket-id-sender": socket.id })
                console.log("message", matchingRoom, ":", sender, data)

                connections[matchingRoom].forEach((elem) => {
                    io.to(elem).emit("chat-message", data, sender, socket.id)
                })
            }

        })

        socket.on("disconnect", () => {

            var diffTime = Math.abs(timeOnline[socket.id] - new Date())

            var key

            for (const [k, v] of JSON.parse(JSON.stringify(Object.entries(connections)))) {

                for (let a = 0; a < v.length; ++a) {
                    if (v[a] === socket.id) {
                        key = k

                        for (let a = 0; a < connections[key].length; ++a) {
                            io.to(connections[key][a]).emit('user-left', socket.id)
                        }

                        var index = connections[key].indexOf(socket.id)

                        connections[key].splice(index, 1)
                        raisedHands.get(key)?.delete(socket.id);

publishRaisedHands(io, key);

if (connections[key].length === 0) {
    raisedHands.delete(key);
    whiteboards.delete(key);
}
                        delete participantNames[socket.id];

publishParticipants(io, key);
delete socketUsers[socket.id];

if (activeHosts[key] === socket.id) {

    delete activeHosts[key];

}

publishHost(io, key);
publishQueue(io, key);

                        if (connections[key].length === 0) {
                            delete meetingOwners[key];
                            delete connections[key]
                            delete messages[key]
                        }
                    }
                }

            }


        })


    })


    return io;
}

