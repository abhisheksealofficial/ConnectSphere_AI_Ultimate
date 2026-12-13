import axios from "axios";
import server from "../environment";
import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import withAuth from "../utils/withAuth";
import "../styles/sphere.css";

function Home() {

    const nav = useNavigate();

    const { addToUserHistory } = useContext(AuthContext);

    const [code, C] = useState("");
    const [title, T] = useState("");
    const [date, D] = useState("");
    const [error, E] = useState("");
    const [dark, B] = useState(false);

    const key = "sphere-schedule";

    const [items, I] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem(key) || "[]");
        } catch {
            return [];
        }
    });

    const make = () => crypto.randomUUID().slice(0, 12);

    // Register meeting creator in database
    const registerMeeting = async (meetingCode) => {

        await axios.post(
            `${server}/api/v1/users/create-meeting`,
            {
                token: localStorage.getItem("token"),
                meetingCode: meetingCode
            }
        );

    };

    // Start a new meeting
    const startMeeting = async () => {

        try {

            E("");

            const meetingCode = make();

            await registerMeeting(meetingCode);

            await join(meetingCode);

        } catch (error) {

            E(
                error.response?.data?.message ||
                "Unable to create meeting"
            );

        }

    };

    // Save scheduled meetings
    const save = (x) => {

        I(x);

        localStorage.setItem(key, JSON.stringify(x));

    };

    // Join an existing meeting
    const join = async (c) => {

        c = c.trim();

        if (!/^[a-zA-Z0-9_-]{3,80}$/.test(c)) {

            E("Enter a valid meeting code");
            return;

        }

        try {

            E("");

            await addToUserHistory(c);

            nav("/" + c);

        } catch (e) {

            E(e.message);

        }

    };

    // Schedule a new meeting
    const scheduleMeeting = async () => {

        if (
            !title.trim() ||
            !date ||
            new Date(date) <= new Date()
        ) {

            E("Enter a title and future date");
            return;

        }

        try {

            const meetingCode = make();

            await registerMeeting(meetingCode);

            save([
                ...items,
                {
                    title,
                    date,
                    code: meetingCode
                }
            ]);

            T("");
            D("");
            E("");

        } catch (error) {

            E(
                error.response?.data?.message ||
                "Unable to schedule meeting"
            );

        }

    };

    return (

        <main className={"sphere " + (dark ? "night" : "")}>

            <header>

                <strong>◉ ConnectSphere AI</strong>

                <div>

                    <button onClick={() => B(!dark)}>
                        Theme
                    </button>

                    <button onClick={() => nav("/history")}>
                        History
                    </button>

                    <button
                        onClick={() => {
                            localStorage.removeItem("token");
                            nav("/auth");
                        }}
                    >
                        Logout
                    </button>

                </div>

            </header>

            <h1>Your meeting workspace</h1>

            <p>
                Start a conversation or plan your next meeting.
            </p>

            <section className="cards">

                {/* New Meeting */}

                <article>

                    <h2>New meeting</h2>

                    <button
                        className="primary"
                        onClick={startMeeting}
                    >
                        Start now
                    </button>

                </article>

                {/* Join Meeting */}

                <article>

                    <h2>Join meeting</h2>

                    <input
                        type="text"
                        placeholder="Enter meeting code"
                        value={code}
                        onChange={(e) => C(e.target.value)}
                    />

                    <button
                        className="primary"
                        onClick={() => join(code)}
                    >
                        Join meeting
                    </button>

                </article>

                {/* Schedule Meeting */}

                <article>

                    <h2>Schedule meeting</h2>

                    <input
                        type="text"
                        placeholder="Meeting title"
                        value={title}
                        onChange={(e) => T(e.target.value)}
                    />

                    <input
                        type="datetime-local"
                        value={date}
                        onChange={(e) => D(e.target.value)}
                    />

                    <button
                        className="primary"
                        onClick={scheduleMeeting}
                    >
                        Schedule
                    </button>

                </article>

            </section>

            {error && <p role="alert">{error}</p>}

            <h2>Upcoming meetings (this browser)</h2>

            {items.length === 0 && (
                <p>No scheduled meetings yet.</p>
            )}

            {items.map((x) => (

                <article className="scheduled" key={x.code}>

                    <strong>{x.title}</strong>

                    <span>
                        {new Date(x.date).toLocaleString()}
                    </span>

                    <button onClick={() => join(x.code)}>
                        Join
                    </button>

                    <button
                        onClick={() =>
                            navigator.clipboard
                                .writeText(
                                    window.location.origin +
                                    "/" +
                                    x.code
                                )
                                .catch(() =>
                                    E("Could not copy link")
                                )
                        }
                    >
                        Copy link
                    </button>

                    <button
                        onClick={() =>
                            save(
                                items.filter(
                                    (y) => y.code !== x.code
                                )
                            )
                        }
                    >
                        Delete
                    </button>

                </article>

            ))}

        </main>

    );

}

export default withAuth(Home);