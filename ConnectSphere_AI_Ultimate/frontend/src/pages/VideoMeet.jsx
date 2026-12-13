import Whiteboard from "../components/Whiteboard";

import DrawIcon from "@mui/icons-material/Draw";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ImageIcon from "@mui/icons-material/Image";
import { createBackgroundProcessor } from "../utils/backgroundProcessor";
import PushPinIcon from '@mui/icons-material/PushPin';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import PanToolIcon from '@mui/icons-material/PanTool';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EmojiEmotionsIcon from '@mui/icons-material/EmojiEmotionsOutlined';
import MeetingTools from './MeetingTools';
import React, { useEffect, useRef, useState } from 'react'
import io from "socket.io-client";
import { Badge, IconButton, TextField } from '@mui/material';
import { Button } from '@mui/material';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff'
import styles from "../styles/videoComponent.module.css";
import CallEndIcon from '@mui/icons-material/CallEnd'
import MicIcon from '@mui/icons-material/Mic'
import MicOffIcon from '@mui/icons-material/MicOff'
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare'
import ChatIcon from '@mui/icons-material/Chat'
import server from '../environment';

const server_url = server;

var connections = {};

const peerConfigConnections = {
    "iceServers": [
        { "urls": "stun:stun.l.google.com:19302" }
    ]
}

export default function VideoMeetComponent() {

    var socketRef = useRef();
    let socketIdRef = useRef();

    let localVideoref = useRef();

    let [videoAvailable, setVideoAvailable] = useState(true);

    let [audioAvailable, setAudioAvailable] = useState(true);

    let [video, setVideo] = useState(true);

    let [audio, setAudio] = useState(true);

    let [screen, setScreen] = useState();

    let [showModal, setModal] = useState(false);

    let [screenAvailable, setScreenAvailable] = useState();

    let [messages, setMessages] = useState([])

    let [message, setMessage] = useState("");

    let [newMessages, setNewMessages] = useState(0);

    let [askForUsername, setAskForUsername] = useState(true);

    let [username, setUsername] = useState("");
    const [notice,setNotice]=useState("");
    const [whiteboard, setWhiteboard] = useState({
    open: false,
    locked: false,
    items: []
});

const [showWhiteboard, setShowWhiteboard] =
    useState(false);

const whiteboardOpenRef = useRef(false);
    const [raisedHands, setRaisedHands] = useState([]);
    const [showReactions, setShowReactions] = useState(false);

const [floatingReactions, setFloatingReactions] = useState([]);

const reactionTimers = useRef(new Set());

const reactionEmojis = [
    "💖", "👍", "🎉", "👏",
    "😂", "😮", "😢", "🤔", "👎"
];
const sendReaction = (emoji) => {

    socketRef.current?.emit("reaction", emoji);

};
    const [events,setEvents]=useState([]);

    const videoRef = useRef([])

    let [videos, setVideos] = useState([])
    const [hostId, setHostId] = useState(null);
    const [joinStatus, setJoinStatus] = useState("idle");

const [waitingQueue, setWaitingQueue] = useState([]);
const [hostMenuAnchor, setHostMenuAnchor] = useState(null);

const [selectedParticipant, setSelectedParticipant] =
    useState(null);

const [screenRequest, setScreenRequest] =
    useState(false);
    const [pinnedId, setPinnedId] = useState(null);

const activeSpeakerId = pinnedId || hostId || null;
const openHostMenu = (event, participantId) => {

    setHostMenuAnchor(event.currentTarget);
    setSelectedParticipant(participantId);

};

const closeHostMenu = () => {

    setHostMenuAnchor(null);
    setSelectedParticipant(null);

};

const hostControl = (action) => {

    if (
        hostId !== socketIdRef.current ||
        !selectedParticipant
    ) {
        return;
    }

    socketRef.current?.emit("host-control", {

        targetId: selectedParticipant,
        action: action

    });

    closeHostMenu();

};

const togglePin = (id) => {

    if (!id) return;

    setLayout("spotlight");

    setPinnedId(previous =>
        previous === id ? null : id
    );

};

useEffect(() => {

    if (
        pinnedId &&
        pinnedId !== socketIdRef.current &&
        !videos.some(v => v.socketId === pinnedId)
    ) {
        setPinnedId(null);
    }

}, [videos, pinnedId]);
    const [participantNames, setParticipantNames] = useState({});

const getParticipantName = (id) => {
    return participantNames[id] || "Guest";
};
    const [elapsed, setElapsed] = useState(0);
const [showPeople, setShowPeople] = useState(false);
const [showInfo, setShowInfo] = useState(false);
const [layout, setLayout] = useState("spotlight");

useEffect(() => {
    if (askForUsername) return;

    const timer = setInterval(() => {
        setElapsed(previous => previous + 1);
    }, 1000);

    return () => clearInterval(timer);

}, [askForUsername]);

const meetingTime =
    String(Math.floor(elapsed / 3600)).padStart(2, "0") +
    ":" +
    String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0") +
    ":" +
    String(elapsed % 60).padStart(2, "0");

const meetingCode =
    window.location.pathname.split("/").filter(Boolean).pop();

const copyMeetingLink = async () => {
    try {
        await navigator.clipboard.writeText(window.location.href);
        setNotice("Meeting link copied");
    } catch {
        setNotice("Unable to copy meeting link");
    }
};

const toggleFullscreen = async () => {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch {
        setNotice("Fullscreen is unavailable");
    }
};

    // TODO
    // if(isChrome() === false) {


    // }

    const rawMedia = useRef(null);
    const processor = useRef(null);
    const screenMedia = useRef(null);
    const mediaPrefs = useRef({ video: true, audio: true });
    const effectVersion = useRef(0);
    const [mediaReady, setMediaReady] = useState(false);
    const [backgroundOpen, setBackgroundOpen] = useState(false);
    const [background, setBackground] = useState("none");
    const [backgroundBusy, setBackgroundBusy] = useState(false);
    const [mediaError, setMediaError] = useState("");

    const attachPreview = () => {
        if (localVideoref.current && window.localStream) {
            localVideoref.current.srcObject = window.localStream;
        }
    };

    const publishMedia = async () => {
        const raw = rawMedia.current;
        if (!raw) return;
        const camera = processor.current?.track || raw.getVideoTracks()[0];
        const visual = screenMedia.current?.getVideoTracks()[0] || camera;
        const microphone = raw.getAudioTracks()[0];
        if (camera) camera.enabled = mediaPrefs.current.video;
        if (microphone) microphone.enabled = mediaPrefs.current.audio;
        const tracks = [visual, microphone].filter(Boolean);
        window.localStream = new MediaStream(tracks);
        attachPreview();
        await Promise.all(Object.values(connections).map(async peer => {
            for (const sender of peer.getSenders()) {
                const track = tracks.find(t => t.kind === sender.track?.kind);
                if (track && sender.track !== track) await sender.replaceTrack(track);
            }
        }));
    };

    useEffect(() => {
        let cancelled = false;
        setScreenAvailable(!!navigator.mediaDevices?.getDisplayMedia);
        (async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({video: {width: {ideal: 640}, height: {ideal: 360}, frameRate: {ideal: 24}}, audio: true});
                if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
                rawMedia.current = stream;
                await publishMedia();
                setMediaReady(true);
            } catch (error) {
                if (!cancelled) setMediaError("Camera or microphone unavailable. Check browser permissions and reload.");
            }
        })();
        return () => {
            cancelled = true;
            effectVersion.current++;
            processor.current?.stop();
            rawMedia.current?.getTracks().forEach(t => t.stop());
            screenMedia.current?.getTracks().forEach(t => t.stop());
            socketRef.current?.disconnect();
        };
    }, []);

    useEffect(() => { attachPreview(); }, [askForUsername]);
    useEffect(() => {

    return () => {

        reactionTimers.current.forEach(timer =>
            clearTimeout(timer)
        );

        reactionTimers.current.clear();

    };

}, []);

    const chooseBackground = async (mode, file) => {
        const version = ++effectVersion.current;
        setBackgroundBusy(true);
        setMediaError("");
        let next = null;
        try {
            if (mode !== "none") next = await createBackgroundProcessor(rawMedia.current, mode, file);
            if (version !== effectVersion.current) { next?.stop(); return; }
            const old = processor.current;
            processor.current = next;
            try { await publishMedia(); } finally { old?.stop(); }
            setBackground(mode);
        } catch (error) {
            if (version === effectVersion.current) setMediaError("Background could not be applied: " + error.message);
        } finally {
            if (version === effectVersion.current) setBackgroundBusy(false);
        }
    };

    const getMedia = () => { connectToSocketServer(); };

    let gotMessageFromServer = (fromId, message) => {
        var signal = JSON.parse(message)

        if (fromId !== socketIdRef.current) {
            if (signal.sdp) {
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                    if (signal.sdp.type === 'offer') {
                        connections[fromId].createAnswer().then((description) => {
                            connections[fromId].setLocalDescription(description).then(() => {
                                socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }))
                            }).catch(e => console.log(e))
                        }).catch(e => console.log(e))
                    }
                }).catch(e => console.log(e))
            }

            if (signal.ice) {
                connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log(e))
            }
        }
    }




    let connectToSocketServer = () => {
        socketRef.current = io.connect(server_url, { secure: false })
        socketRef.current.on("host-muted", () => {

    mediaPrefs.current.audio = false;

    setAudio(false);

    rawMedia.current?.getAudioTracks().forEach(track => {
        track.enabled = false;
    });

    publishMedia().catch(console.error);

    setNotice("The host muted your microphone.");

});

socketRef.current.on("host-camera-off", () => {

    mediaPrefs.current.video = false;

    setVideo(false);

    rawMedia.current?.getVideoTracks().forEach(track => {
        track.enabled = false;
    });

    if (processor.current?.track) {
        processor.current.track.enabled = false;
    }

    publishMedia().catch(console.error);

    setNotice("The host turned off your camera.");

});

socketRef.current.on("host-request-screen", () => {

    setScreenRequest(true);

    setNotice("The host requested you to share your screen.");

});

const leaveByHost = (message) => {

    effectVersion.current++;

    processor.current?.stop();

    rawMedia.current?.getTracks().forEach(track => {
        track.stop();
    });

    screenMedia.current?.getTracks().forEach(track => {
        track.stop();
    });

    Object.values(connections).forEach(peer => {
        peer.close();
    });

    connections = {};

    socketRef.current?.disconnect();

    alert(message);

    window.location.href = "/home";

};

socketRef.current.on("host-removed", () => {

    leaveByHost("The host removed you from the meeting.");

});

socketRef.current.on("host-blocked", () => {

    leaveByHost("The host blocked you from this meeting.");

});

socketRef.current.on("host-control-error", message => {

    setNotice(message);

});
        socketRef.current.on("meeting-waiting", () => {
    setJoinStatus("waiting");
});

socketRef.current.on("meeting-admitted", () => {
    setJoinStatus("admitted");
    setAskForUsername(false);
});

socketRef.current.on("meeting-denied", () => {
    setJoinStatus("denied");
    socketRef.current.disconnect();
});

socketRef.current.on("waiting-queue", queue => {

    setWaitingQueue(queue);

    if (queue.length > 0) {

        setShowPeople(true);
        setModal(false);
        setShowInfo(false);

        setNotice(
            `${queue.length} participant(s) waiting to join`
        );

    }
    else {

        setNotice("");
        setShowPeople(false);

    }

});
socketRef.current.on("disconnect", () => {

    setAskForUsername(true);
    setHostId(null);
    setWaitingQueue([]);

    Object.values(connections).forEach(peer => peer.close());

    connections = {};

    setVideos([]);
    videoRef.current = [];

    setJoinStatus(previous =>
        previous === "denied" ? previous : "connecting"
    );

});

        socketRef.current.on('signal', gotMessageFromServer)
        socketRef.current.on("meeting-participants", (participants) => {

    const names = {};

    participants.forEach(participant => {
        names[participant.id] = participant.name;
    });

    setParticipantNames(names);

});
        socketRef.current.on("meeting-host", (id) => {
    setHostId(id);
});
socketRef.current.on("meeting-error", (message) => {

    alert(message);

    window.location.href = "/home";

});

        socketRef.current.on('connect', () => {

    socketIdRef.current = socketRef.current.id;

    socketRef.current.emit(
        'join-call',
        window.location.pathname,
        username,
        localStorage.getItem("token")
    );
});
            socketRef.current.on('chat-message', addMessage)
            socketRef.current.on("whiteboard-state", (data) => {

    setWhiteboard(data);

    if (data.open && !whiteboardOpenRef.current) {
        setShowWhiteboard(true);
    }

    if (!data.open) {
        setShowWhiteboard(false);
    }

    whiteboardOpenRef.current = data.open;

});
            socketRef.current.on("raised-hands", (hands) => {
    setRaisedHands(hands);
});
            socketRef.current.on("reaction", (data) => {

    if (!data?.id || !data?.emoji) return;

    const reaction = {
        ...data,
        position: 3 + Math.random() * 12
    };

    setFloatingReactions(previous => [
        ...previous,
        reaction
    ]);

    const timer = setTimeout(() => {

        setFloatingReactions(previous =>
            previous.filter(item =>
                item.id !== reaction.id
            )
        );

        reactionTimers.current.delete(timer);

    }, 4000);

    reactionTimers.current.add(timer);

});

            
socketRef.current.on('user-left', (id) => {

    if (connections[id]) {
        connections[id].close();
        delete connections[id];
    }

    setVideos((videos) => {
        const updated = videos.filter(
            (video) => video.socketId !== id
        );

        videoRef.current = updated;

        return updated;
    });

});


            socketRef.current.on('user-joined', (id, clients) => {
                clients.forEach((socketListId) => {
                    if (
    socketListId === socketIdRef.current ||
    connections[socketListId]
) {
    return;
}

                    connections[socketListId] = new RTCPeerConnection(peerConfigConnections)
                    // Wait for their ice candidate       
                    connections[socketListId].onicecandidate = function (event) {
                        if (event.candidate != null) {
                            socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }))
                        }
                    }

                    // Wait for their video stream
                    connections[socketListId].onaddstream = (event) => {
                        console.log("BEFORE:", videoRef.current);
                        console.log("FINDING ID: ", socketListId);

                        let videoExists = videoRef.current.find(video => video.socketId === socketListId);

                        if (videoExists) {
                            console.log("FOUND EXISTING");

                            // Update the stream of the existing video
                            setVideos(videos => {
                                const updatedVideos = videos.map(video =>
                                    video.socketId === socketListId ? { ...video, stream: event.stream } : video
                                );
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        } else {
                            // Create a new video
                            console.log("CREATING NEW");
                            let newVideo = {
                                socketId: socketListId,
                                stream: event.stream,
                                autoplay: true,
                                playsinline: true
                            };

                            setVideos(videos => {
                                const updatedVideos = [...videos, newVideo];
                                videoRef.current = updatedVideos;
                                return updatedVideos;
                            });
                        }
                    };


                    // Add the local video stream
                    if (window.localStream !== undefined && window.localStream !== null) {
                        connections[socketListId].addStream(window.localStream)
                    } else {
                        let blackSilence = (...args) => new MediaStream([black(...args), silence()])
                        window.localStream = blackSilence()
                        connections[socketListId].addStream(window.localStream)
                    }
                })

                if (id === socketIdRef.current) {
                    for (let id2 in connections) {
                        if (id2 === socketIdRef.current) continue


                        connections[id2].createOffer().then((description) => {
                            connections[id2].setLocalDescription(description)
                                .then(() => {
                                    socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }))
                                })
                                .catch(e => console.log(e))
                        })
                    }
                }
            })
        
    }

    let silence = () => {
        let ctx = new AudioContext()
        let oscillator = ctx.createOscillator()
        let dst = oscillator.connect(ctx.createMediaStreamDestination())
        oscillator.start()
        ctx.resume()
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false })
    }
    let black = ({ width = 640, height = 480 } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height })
        canvas.getContext('2d').fillRect(0, 0, width, height)
        let stream = canvas.captureStream()
        return Object.assign(stream.getVideoTracks()[0], { enabled: false })
    }

    const handleVideo = () => {
        mediaPrefs.current.video = !mediaPrefs.current.video;
        setVideo(mediaPrefs.current.video);
        publishMedia().catch(console.error);
    };
    const handleAudio = () => {
        mediaPrefs.current.audio = !mediaPrefs.current.audio;
        setAudio(mediaPrefs.current.audio);
        publishMedia().catch(console.error);
    };
    const handleScreen = async () => {
        const stop = async () => {
            const old = screenMedia.current;
            screenMedia.current = null;
            old?.getTracks().forEach(t => t.stop());
            setScreen(false);
            await publishMedia();
        };
        try {
            if (screenMedia.current) return await stop();
            const stream = await navigator.mediaDevices.getDisplayMedia({video: true, audio: false});
            screenMedia.current = stream;
            stream.getVideoTracks()[0].onended = () => stop().catch(console.error);
            setScreen(true);
            await publishMedia();
        } catch (error) { console.error(error); }
    };

    let handleEndCall = () => {
        try {
            let tracks = localVideoref.current.srcObject.getTracks()
            tracks.forEach(track => track.stop())
        } catch (e) { }
        window.location.href = "/"
    }

    let openChat = () => {
        setModal(true);
        setNewMessages(0);
    }
    let closeChat = () => {
        setModal(false);
    }
    let handleMessage = (e) => {
        setMessage(e.target.value);
    }

    const addMessage = (data, sender, socketIdSender) => {
        setMessages((prevMessages) => [
            ...prevMessages,
            { sender: sender, data: data }
        ]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages((prevNewMessages) => prevNewMessages + 1);
        }
    };



    let sendMessage = () => {
        console.log(socketRef.current);
        socketRef.current.emit('chat-message', message, username)
        setMessage("");

        // this.setState({ message: "", sender: username })
    }

    
    let connect = () => {
    setJoinStatus("connecting");
    getMedia();
}


    return (
    <div className={styles.meetRoot}>

        {askForUsername ? (

            /* PRE-MEETING LOBBY */

            <div className={styles.meetLobby}>

                <header className={styles.lobbyHeader}>
                    <VideocamIcon />
                    <span>ConnectSphere AI</span>
                </header>

                <div className={styles.lobbyContent}>

                    <div className={styles.lobbyPreview} style={{position: "relative"}}> 

                        <video
                            ref={localVideoref}
                            autoPlay
                            muted
                            playsInline
                        />

                        
<div
    style={{
        position: "absolute",
        bottom: 44,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
        zIndex: 10
    }}
>

    {/* MICROPHONE BUTTON */}

    <IconButton
        title={audio ? "Mute microphone" : "Unmute microphone"}
        aria-label={audio ? "Mute microphone" : "Unmute microphone"}
        disabled={!mediaReady}
        onClick={handleAudio}
        sx={{
            width: "58px",
            height: "58px",
            flexShrink: 0,
            color: "#ffffff",
            backgroundColor: audio ? "#374151" : "#dc2626",
            border: "2px solid #ffffff",
            boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
            transition: "background-color 0.2s ease",

            "&:hover": {
                backgroundColor: audio ? "#4b5563" : "#b91c1c"
            },

            "&.Mui-disabled": {
                color: "#ffffff",
                backgroundColor: "#6b7280",
                opacity: 0.8
            }
        }}
    >
        {audio
            ? <MicIcon sx={{ fontSize: 30 }} />
            : <MicOffIcon sx={{ fontSize: 30 }} />
        }
    </IconButton>


    {/* CAMERA BUTTON */}

    <IconButton
        title={video ? "Turn camera off" : "Turn camera on"}
        aria-label={video ? "Turn camera off" : "Turn camera on"}
        disabled={!mediaReady}
        onClick={handleVideo}
        sx={{
            width: "58px",
            height: "58px",
            flexShrink: 0,
            color: "#ffffff",
            backgroundColor: video ? "#374151" : "#dc2626",
            border: "2px solid #ffffff",
            boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
            transition: "background-color 0.2s ease",

            "&:hover": {
                backgroundColor: video ? "#4b5563" : "#b91c1c"
            },

            "&.Mui-disabled": {
                color: "#ffffff",
                backgroundColor: "#6b7280",
                opacity: 0.8
            }
        }}
    >
        {video
            ? <VideocamIcon sx={{ fontSize: 30 }} />
            : <VideocamOffIcon sx={{ fontSize: 30 }} />
        }
    </IconButton>


    {/* BACKGROUND BUTTON */}

    <Button
        startIcon={<ImageIcon />}
        variant="contained"
        disabled={!mediaReady}
        onClick={() => setBackgroundOpen(v => !v)}
    >
        Backgrounds
    </Button>

</div>

                        {backgroundOpen && <div style={{position: "absolute", top: 8, right: 8, zIndex: 6, background: "#222", color: "white", padding: 8, borderRadius: 8, display: "grid", gap: 4}}>
                            {[["none", "Original"], ["blur", "Blur"], ["office", "Office"], ["nature", "Nature"]].map(([mode, label]) => <Button key={mode} disabled={backgroundBusy} variant={background === mode ? "contained" : "text"} onClick={() => chooseBackground(mode)}>{label}</Button>)}
                            <Button component="label" disabled={backgroundBusy}>Custom image<input hidden type="file" accept="image/*" onChange={e => { const file = e.target.files?.[0]; if (file) chooseBackground("custom", file); }} /></Button>
                            <Button onClick={() => setBackgroundOpen(false)}>Close</Button>
                        </div>}
                        <div className={styles.previewName}>
                            {username || "Your preview"}
                        </div>

                    </div>

                    <div className={styles.lobbyDetails}>
                        {mediaError && <p role="alert">{mediaError}</p>}
                        {backgroundBusy && <p>Applying background...</p>}

                        <h1>
    {joinStatus === "waiting"
        ? "Waiting for host approval"
        : joinStatus === "denied"
        ? "Request declined"
        : joinStatus === "connecting"
        ? "Connecting..."
        : "Ready to join?"}
</h1>

<p>
    {joinStatus === "waiting"
        ? "The host will admit you shortly. Please wait."
        : joinStatus === "denied"
        ? "The host declined your request. You may return home."
        : "Enter your name to request access to the meeting."}
</p>
                        <TextField
                            fullWidth
                            label="Your name"
                            value={username}
                            onChange={e =>
                                setUsername(e.target.value)
                            }
                        />

                        <Button
                            variant="contained"
                            disabled={!username.trim() || joinStatus !== "idle" || !mediaReady || backgroundBusy}
                            onClick={connect}
                            sx={{
                                borderRadius: "30px",
                                padding: "12px 35px",
                                marginTop: "25px",
                                textTransform: "none"
                            }}
                        >
                            Ask to join
                        </Button>

                        <Button
                            onClick={() =>
                                window.location.href = "/"
                            }
                            sx={{
                                marginTop: "15px",
                                textTransform: "none"
                            }}
                        >
                            Back to Home
                        </Button>

                    </div>

                </div>

            </div>

        ) : (

            /* LIVE MEETING */

            <div className={styles.meetVideoContainer}>

                {/* TOP HEADER */}

                <header className={styles.meetingHeader}>

                    <div className={styles.meetingTitle}>
                        {meetingTime}
                        <span>|</span>
                        {meetingCode}

                        <IconButton
                            title="Meeting information"
                            onClick={() => {
                                setShowInfo(!showInfo);
                                setShowPeople(false);
                                setModal(false);
                            }}
                        >
                            <InfoOutlinedIcon />
                        </IconButton>
                    </div>

                    <div className={styles.participantCount}>

                        <PeopleAltIcon />

                        {videos.filter(
                            v => v.socketId !== socketIdRef.current
                        ).length + 1}

                    </div>

                </header>

                {/* VIDEO AREA */}

                
{/* VIDEO AREA */}

<div className={
    layout === "grid"
        ? styles.gridStage
        : styles.newMeetingStage
}>

    {layout !== "grid" &&
        !activeSpeakerId && (

        <div className={styles.mainScreen}>

            <div className={styles.waitingHost}>

                <PeopleAltIcon
                    sx={{ fontSize: 65 }}
                />

                <h2>Waiting for the host to join</h2>

                <p>
                    You can pin another participant
                    while waiting.
                </p>

            </div>

        </div>

    )}

    {[
        {
            socketId: socketIdRef.current,
            name: username,
            isLocal: true
        },

        ...videos
            .filter(
                v => v.socketId !== socketIdRef.current
            )
            .map(v => ({
                ...v,
                name: getParticipantName(v.socketId),
                isLocal: false
            }))

    ].map(person => (

        <div

            key={
                person.isLocal
                    ? "local"
                    : person.socketId
            }

            className={
                layout === "grid"
                    ? styles.gridVideo
                    : activeSpeakerId &&
                      person.socketId === activeSpeakerId
                    ? styles.mainScreen
                    : styles.smallScreen
            }

            onDoubleClick={() =>
                togglePin(person.socketId)
            }

        >

            <video

                autoPlay

                playsInline

                muted={person.isLocal}

                ref={element => {

                    if (person.isLocal) {
                        localVideoref.current = element;
                    }

                    const stream = person.isLocal
                        ? window.localStream
                        : person.stream;

                    if (
                        element &&
                        stream &&
                        element.srcObject !== stream
                    ) {
                        element.srcObject = stream;
                    }

                }}

            />

            {person.isLocal && !video && (

                <div className={styles.cameraAvatar}>

                    {username.charAt(0).toUpperCase()}

                </div>

            )}
{raisedHands.includes(person.socketId) && (

    <div
        style={{
            position: "absolute",
            top: "12px",
            left: "12px",
            zIndex: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#a8c7fa",
            color: "#062e6f",
            padding: "10px",
            borderRadius: "50%",
            boxShadow: "0 2px 8px #0004"
        }}

        title={`${person.name} raised a hand`}
    >
        <PanToolIcon />
    </div>

)}
            <div className={styles.videoName}>

                {person.name}

                {person.isLocal ? " (You)" : ""}

                {hostId &&
                 person.socketId === hostId
                    ? " · Host"
                    : ""}

                {pinnedId &&
                 person.socketId === pinnedId
                    ? " · Pinned"
                    : ""}

            </div>

            <button

                className={styles.pinButton}

                title={
                    pinnedId === person.socketId
                        ? "Unpin participant"
                        : "Pin participant"
                }

                onClick={() =>
                    togglePin(person.socketId)
                }

                onDoubleClick={event =>
                    event.stopPropagation()
                }

            >

                {pinnedId &&
                 pinnedId === person.socketId
                    ? <PushPinIcon />
                    : <PushPinOutlinedIcon />}

            </button>

            {person.isLocal && !audio && (

                <div className={styles.mutedIndicator}>

                    <MicOffIcon />

                </div>

            )}

        </div>

    ))}

    {pinnedId && (

        <button

            className={styles.restoreHostButton}

            onClick={() => {

                setPinnedId(null);

                setLayout("spotlight");

            }}

        >

            Return to host

        </button>

    )}

</div>

{hostId &&
 hostId === socketIdRef.current &&
 waitingQueue.length > 0 && (

    <div
        style={{
            position: "fixed",
            top: "80px",
            right: "20px",
            width: "340px",
            maxWidth: "calc(100vw - 40px)",
            maxHeight: "70vh",
            overflowY: "auto",
            zIndex: 999999,
            backgroundColor: "#ffffff",
            color: "#202124",
            borderRadius: "16px",
            padding: "20px",
            boxShadow: "0 8px 35px rgba(0,0,0,0.35)"
        }}
    >

        <h3 style={{ marginTop: 0 }}>
            Waiting to join ({waitingQueue.length})
        </h3>

        {waitingQueue.map(person => (

            <div
                key={person.id}
                style={{
                    padding: "12px 0",
                    borderBottom: "1px solid #dadce0"
                }}
            >

                <strong>
                    {person.name}
                </strong>

                <p style={{
                    fontSize: "13px",
                    color: "#5f6368"
                }}>
                    Wants to join this meeting
                </p>

                <div style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px"
                }}>

                    <Button
                        variant="outlined"
                        color="error"
                        onClick={() =>
                            socketRef.current?.emit(
                                "waiting-decision",
                                person.id,
                                false
                            )
                        }
                    >
                        Deny
                    </Button>

                    <Button
                        variant="contained"
                        onClick={() =>
                            socketRef.current?.emit(
                                "waiting-decision",
                                person.id,
                                true
                            )
                        }
                    >
                        Admit
                    </Button>

                </div>

            </div>

        ))}

    </div>

)}

                {/* MEETING NOTIFICATIONS */}
                <div
    style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 9000
    }}
>
    {floatingReactions.map(reaction => (

        <div
            key={reaction.id}
            ref={element => {
                if (!element || element.dataset.animated) return;
                element.dataset.animated = "true";
                element.animate([
                    { transform: "translateY(0) scale(0.5)", opacity: 0 },
                    { transform: "translateY(-40px) scale(1.2)", opacity: 1, offset: 0.15 },
                    { transform: "translateY(-150px) scale(1)", opacity: 1, offset: 0.45 },
                    { transform: "translateY(-280px) scale(1)", opacity: 0.8, offset: 0.75 },
                    { transform: "translateY(-400px) scale(0.8)", opacity: 0 }
                ], {
                    duration: 4000,
                    easing: "linear",
                    fill: "forwards"
                });
            }}
            style={{
                position: "absolute",
                bottom: "100px",
                left: `${reaction.position}%`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
                pointerEvents: "none"
            }}
        >

            <span
                style={{
                    fontSize: "40px",
                    lineHeight: 1.2
                }}
            >
                {reaction.emoji}
            </span>

            <span
                style={{
                    background: "#202124",
                    color: "white",
                    padding: "4px 10px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    whiteSpace: "nowrap"
                }}
            >
                {reaction.sender}
            </span>

        </div>

    ))}
</div>

                {notice && (
                    <div
                        className={styles.meetingNotice}
                        role="status"
                        onClick={() => setNotice("")}
                    >
                        {notice}
                    </div>
                )}

                {/* CHAT SIDEBAR */}

                {showModal && (

                    <aside className={styles.meetSidebar}>

                        <div className={styles.sidebarHeader}>

                            <h2>In-call messages</h2>

                            <IconButton
                                onClick={() => setModal(false)}
                            >
                                <CloseIcon />
                            </IconButton>

                        </div>

                        <div className={styles.chattingDisplay}>

                            {messages.length === 0 && (
                                <p>No messages yet.</p>
                            )}

                            {messages.map((item, index) => (

                                <div
                                    className={styles.chatMessage}
                                    key={index}
                                >
                                    <strong>{item.sender}</strong>
                                    <p>{item.data}</p>
                                </div>

                            ))}

                        </div>

                        <div className={styles.chatInput}>

                            <input
                                placeholder="Send a message"
                                value={message}
                                onChange={e =>
                                    setMessage(e.target.value)
                                }
                                onKeyDown={e => {
                                    if (
                                        e.key === "Enter" &&
                                        message.trim()
                                    ) {
                                        sendMessage();
                                    }
                                }}
                            />

                            <Button
                                disabled={!message.trim()}
                                onClick={sendMessage}
                            >
                                Send
                            </Button>

                        </div>

                    </aside>

                )}

                {/* PARTICIPANTS SIDEBAR */}

                {showPeople && (

                    <aside className={styles.meetSidebar}>

                        <div className={styles.sidebarHeader}>

                            <h2>People</h2>

                            <IconButton
                                onClick={() =>
                                    setShowPeople(false)
                                }
                            >
                                <CloseIcon />
                            </IconButton>

                        </div>
{hostId === socketIdRef.current && (

    <section style={{
        padding: 12,
        borderBottom: "1px solid #888"
    }}>

        <h3>
            Waiting queue ({waitingQueue.length})
        </h3>

        {!waitingQueue.length && (
            <p>No pending requests</p>
        )}

        {waitingQueue.map(person => (

            <div
                key={person.id}
                style={{ marginBottom: 12 }}
            >

                <strong>{person.name}</strong>

                <div style={{
                    display: "flex",
                    gap: 8,
                    marginTop: 6
                }}>

                    <Button
                        variant="contained"
                        color="success"
                        onClick={() =>
                            socketRef.current.emit(
                                "waiting-decision",
                                person.id,
                                true
                            )
                        }
                    >
                        Admit
                    </Button>

                    <Button
                        variant="outlined"
                        color="error"
                        onClick={() =>
                            socketRef.current.emit(
                                "waiting-decision",
                                person.id,
                                false
                            )
                        }
                    >
                        Deny
                    </Button>

                </div>

            </div>

        ))}

    </section>

)}
                        <div className={styles.peopleRow}>

                            <div className={styles.peopleAvatar}>
                                {username.charAt(0).toUpperCase()}
                            </div>

                            
                            <div>
                                <strong>{username} (You)</strong>
                                <p>
                                    {hostId === socketIdRef.current
                                        ? "Meeting host"
                                        : "Participant"}
                                </p>
                            </div>

                        </div>

                        {videos
                            .filter(
                                v =>
                                    v.socketId !== socketIdRef.current
                            )
                            .map((participant, index) => (

                                <div
                                    className={styles.peopleRow}
                                    key={participant.socketId}
                                >

                                    <div className={styles.peopleAvatar}>
                                        {index + 1}
                                    </div>

                                    <div>
    <strong>
        {getParticipantName(participant.socketId)}
    </strong>

    <p>
        {participant.socketId === hostId
            ? "Meeting host"
            : "Participant"}
    </p>
</div>

{hostId === socketIdRef.current &&
    participant.socketId !== hostId && (

        <IconButton
    title="Host controls"
    onClick={(event) => {
        event.stopPropagation();
        setHostMenuAnchor(event.currentTarget);
        setSelectedParticipant(participant.socketId);
    }}
    sx={{
        marginLeft: "auto",
        color: "inherit",
        cursor: "pointer",
        pointerEvents: "auto"
    }}
>
    <MoreVertIcon />
</IconButton>

)}
                                </div>

                            ))}

                    </aside>

                )}
<Menu
    anchorEl={hostMenuAnchor}
    open={Boolean(hostMenuAnchor)}
    onClose={closeHostMenu}
    sx={{ zIndex: 99999 }}
>
    <MenuItem onClick={() => {
        togglePin(selectedParticipant);
        closeHostMenu();
    }}>
        Pin participant
    </MenuItem>

    <MenuItem onClick={() => hostControl("mute")}>
        Mute microphone
    </MenuItem>

    <MenuItem onClick={() => hostControl("camera-off")}>
        Turn off camera
    </MenuItem>

    <MenuItem onClick={() => hostControl("request-screen")}>
        Request screen sharing
    </MenuItem>

    <MenuItem
        onClick={() => hostControl("kick")}
        sx={{ color: "error.main" }}
    >
        Remove participant
    </MenuItem>

    <MenuItem
        onClick={() => {
            if (window.confirm("Block this participant?")) {
                hostControl("block");
            }
        }}
        sx={{ color: "error.main" }}
    >
        Remove and block
    </MenuItem>
</Menu>
                {/* MEETING INFORMATION */}

                {showInfo && (

                    <aside className={styles.meetSidebar}>

                        <div className={styles.sidebarHeader}>

                            <h2>Meeting details</h2>

                            <IconButton
                                onClick={() => setShowInfo(false)}
                            >
                                <CloseIcon />
                            </IconButton>

                        </div>

                        <div className={styles.infoContent}>

                            <h3>Joining information</h3>

                            <p>{window.location.href}</p>

                            <Button
                                startIcon={<ContentCopyIcon />}
                                onClick={copyMeetingLink}
                            >
                                Copy joining info
                            </Button>

                            <h3>Meeting layout</h3>

                            <Button
                                onClick={() =>
                                    setLayout("spotlight")
                                }
                            >
                                Spotlight
                            </Button>

                            <Button
                                onClick={() => setLayout("grid")}
                            >
                                Tiled
                            </Button>

                        </div>

                    </aside>

                )}
{whiteboard.open && showWhiteboard && (

    <Whiteboard

        socket={socketRef.current}

        board={whiteboard}

        isHost={
            hostId === socketIdRef.current
        }

        onHide={() =>
            setShowWhiteboard(false)
        }

    />

)}
                {/* BOTTOM TOOLBAR */}

                <footer className={styles.meetingFooter}>

                    <div className={styles.meetingControls}>

                        <IconButton
                            title={audio ? "Mute" : "Unmute"}
                            onClick={handleAudio}
                            className={
                                audio
                                    ? styles.controlButton
                                    : styles.disabledControl
                            }
                        >
                            {audio ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>

                        <IconButton
                            title="Toggle camera"
                            onClick={handleVideo}
                            className={
                                video
                                    ? styles.controlButton
                                    : styles.disabledControl
                            }
                        >
                            {video
                                ? <VideocamIcon />
                                : <VideocamOffIcon />}
                        </IconButton>

                        {screenAvailable && (

                            <IconButton
                                title="Share screen"
                                onClick={handleScreen}
                                className={styles.controlButton}
                            >
                                {screen
                                    ? <StopScreenShareIcon />
                                    : <ScreenShareIcon />}
                            </IconButton>

                        )}

                        <div className={styles.reactionWrapper}>

    <IconButton
        title="Send reaction"
        className={styles.controlButton}
        onClick={() =>
            setShowReactions(previous => !previous)
        }
        sx={{
            backgroundColor: showReactions
                ? "#a8c7fa !important"
                : undefined,

            color: showReactions
                ? "#062e6f !important"
                : undefined
        }}
    >
        <EmojiEmotionsIcon />
    </IconButton>

    {showReactions && (

<div
    style={{
        position: "fixed",
        bottom: "95px",
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "4px",
        padding: "6px 10px",
        backgroundColor: "#292a2d",
        border: "none",
        borderRadius: "40px",
        boxShadow: "0 4px 15px #0005",
        zIndex: 99999
    }}

>
            {reactionEmojis.map(emoji => (

                <button
                    key={emoji}
                    type="button"
                    title={`Send ${emoji}`}
                    style={{
    background: "transparent",
    border: "none",
    outline: "none",
    width: "42px",
    height: "42px",
    padding: 0,
    fontSize: "28px",
    lineHeight: 1,
    cursor: "pointer",
    borderRadius: "50%",
    fontFamily: "Segoe UI Emoji, sans-serif"
}}
                    onClick={() => sendReaction(emoji)}
                >
                    {emoji}
                </button>

            ))}

        </div>

    )}

</div>

                        <IconButton
    title={
        raisedHands.includes(socketIdRef.current)
            ? "Lower hand"
            : "Raise hand"
    }

    className={styles.controlButton}

    aria-pressed={
        raisedHands.includes(socketIdRef.current)
    }

    onClick={() =>
        socketRef.current?.emit("toggle-hand")
    }

    sx={{
        backgroundColor:
            raisedHands.includes(socketIdRef.current)
                ? "#a8c7fa !important"
                : undefined,

        color:
            raisedHands.includes(socketIdRef.current)
                ? "#062e6f !important"
                : undefined
    }}
>
    <PanToolIcon />
</IconButton>
<IconButton
    title={
        whiteboard.open
            ? "View whiteboard"
            : "Start whiteboard"
    }

    className={styles.controlButton}

    disabled={
        !whiteboard.open &&
        hostId !== socketIdRef.current
    }

    sx={{
        backgroundColor: whiteboard.open
            ? "#a8c7fa !important"
            : undefined,

        color: whiteboard.open
            ? "#062e6f !important"
            : undefined
    }}

    onClick={() => {

        if (whiteboard.open) {

            setShowWhiteboard(true);

        } else if (
            hostId === socketIdRef.current
        ) {

            socketRef.current?.emit(
                "whiteboard-action",
                { type: "open" }
            );

        }

    }}
>
    <DrawIcon />
</IconButton>
                        <IconButton
                            title="Fullscreen"
                            className={styles.controlButton}
                            onClick={toggleFullscreen}
                        >
                            <FullscreenIcon />
                        </IconButton>

                        <IconButton
                            title="Leave call"
                            className={styles.endCallButton}
                            onClick={handleEndCall}
                        >
                            <CallEndIcon />
                        </IconButton>

                    </div>

                    <div className={styles.sideControls}>

                        <IconButton
                            title="Participants"
                            onClick={() => {
                                setShowPeople(!showPeople);
                                setModal(false);
                                setShowInfo(false);
                            }}
                        >
                            <Badge
    badgeContent={
        hostId === socketIdRef.current
            ? waitingQueue.length
            : 0
    }
    color="error"
>
    <PeopleAltIcon />
</Badge>
                        </IconButton>

                        <Badge
                            badgeContent={newMessages}
                            color="primary"
                        >

                            <IconButton
                                title="Chat"
                                onClick={() => {
                                    setModal(!showModal);
                                    setNewMessages(0);
                                    setShowPeople(false);
                                    setShowInfo(false);
                                }}
                            >
                                <ChatIcon />
                            </IconButton>

                        </Badge>

                        <IconButton
                            title="Meeting details"
                            onClick={() => {
                                setShowInfo(!showInfo);
                                setModal(false);
                                setShowPeople(false);
                            }}
                        >
                            <InfoOutlinedIcon />
                        </IconButton>

                    </div>

                </footer>

            </div>

        )}

    </div>
);
}