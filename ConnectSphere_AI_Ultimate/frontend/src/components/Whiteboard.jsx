
import React, { useEffect, useRef, useState } from "react";
import "../styles/Whiteboard.css";

import EditIcon from "@mui/icons-material/Edit";
import AutoFixNormalIcon from "@mui/icons-material/AutoFixNormal";
import HorizontalRuleIcon from "@mui/icons-material/HorizontalRule";
import CropSquareIcon from "@mui/icons-material/CropSquare";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import TextFieldsIcon from "@mui/icons-material/TextFields";
import StickyNote2Icon from "@mui/icons-material/StickyNote2";
import UndoIcon from "@mui/icons-material/Undo";
import RedoIcon from "@mui/icons-material/Redo";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DownloadIcon from "@mui/icons-material/Download";
import LockIcon from "@mui/icons-material/Lock";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import CloseIcon from "@mui/icons-material/Close";
import FullscreenIcon from "@mui/icons-material/Fullscreen";

export default function Whiteboard({
    socket,
    board,
    isHost,
    onHide
}) {

    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const drawingRef = useRef(null);

    const [tool, setTool] = useState("pen");
    const [color, setColor] = useState("#202124");
    const [width, setWidth] = useState(4);
    const [text, setText] = useState("");

    const canEdit = isHost || !board.locked;

    const send = (type, data) => {
        socket?.emit("whiteboard-action", {
            type,
            data
        });
    };

    const drawItem = (ctx, item) => {

        const canvas = canvasRef.current;
        const points = item.points.map(p => ({
            x: p.x * canvas.width,
            y: p.y * canvas.height
        }));

        if (!points.length) return;

        const first = points[0];
        const last = points[points.length - 1];

        ctx.save();

        ctx.strokeStyle =
            item.tool === "eraser"
                ? "#ffffff"
                : item.color;

        ctx.fillStyle = item.color;

        ctx.lineWidth =
            item.tool === "eraser"
                ? 30
                : item.width;

        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.beginPath();

        switch (item.tool) {

            case "pen":
            case "eraser":

                ctx.moveTo(first.x, first.y);

                if (points.length === 1) {
                    ctx.lineTo(first.x + 0.1, first.y);
                }

                points.forEach(p => {
                    ctx.lineTo(p.x, p.y);
                });

                ctx.stroke();
                break;

            case "line":

                ctx.moveTo(first.x, first.y);
                ctx.lineTo(last.x, last.y);
                ctx.stroke();
                break;

            case "rect":

                ctx.strokeRect(
                    first.x,
                    first.y,
                    last.x - first.x,
                    last.y - first.y
                );

                break;

            case "circle":

                ctx.ellipse(
                    (first.x + last.x) / 2,
                    (first.y + last.y) / 2,
                    Math.abs(last.x - first.x) / 2,
                    Math.abs(last.y - first.y) / 2,
                    0,
                    0,
                    Math.PI * 2
                );

                ctx.stroke();
                break;

            case "text":

                ctx.font = "26px Arial";
                ctx.fillText(
                    item.text,
                    first.x,
                    first.y + 26
                );

                break;

            case "note":

                ctx.fillStyle = "#fff0a3";

                ctx.fillRect(
                    first.x,
                    first.y,
                    220,
                    150
                );

                ctx.fillStyle = item.color;
                ctx.font = "20px Arial";

                const words = item.text.split(" ");

                let line = "";
                let y = first.y + 30;

                for (const word of words) {

                    const next = line + word + " ";

                    if (
                        ctx.measureText(next).width > 195 &&
                        line
                    ) {
                        ctx.fillText(
                            line,
                            first.x + 12,
                            y,
                            195
                        );

                        line = word + " ";
                        y += 25;

                        if (y > first.y + 140) break;

                    } else {
                        line = next;
                    }
                }

                if (y <= first.y + 140) {
                    ctx.fillText(
                        line,
                        first.x + 12,
                        y,
                        195
                    );
                }

                break;

            default:
                break;
        }

        ctx.restore();
    };

    const renderBoard = (preview = null) => {

        const canvas = canvasRef.current;

        if (!canvas) return;

        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#ffffff";

        ctx.fillRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        board.items.forEach(item => {
            drawItem(ctx, item);
        });

        if (preview) {
            drawItem(ctx, preview);
        }
    };

    useEffect(() => {
        renderBoard(drawingRef.current);
    }, [board.items]);

    useEffect(() => {
        if (!canEdit) {
            drawingRef.current = null;
            renderBoard();
        }
    }, [canEdit]);

    const getPoint = (event) => {

        const rect =
            canvasRef.current.getBoundingClientRect();

        return {
            x: Math.max(
                0,
                Math.min(
                    1,
                    (event.clientX - rect.left) / rect.width
                )
            ),

            y: Math.max(
                0,
                Math.min(
                    1,
                    (event.clientY - rect.top) / rect.height
                )
            )
        };
    };

    const startDrawing = (event) => {

        if (!canEdit) return;

        if (event.button !== 0) return;

        const point = getPoint(event);

        if (tool === "text" || tool === "note") {

            if (!text.trim()) {
                alert("Please enter your text first.");
                return;
            }

            send("draw", {
                tool,
                color,
                width,
                text,
                points: [point]
            });

            return;
        }

        drawingRef.current = {
            tool,
            color,
            width,
            points: [point]
        };

        event.currentTarget.setPointerCapture(
            event.pointerId
        );

        renderBoard(drawingRef.current);
    };

    const moveDrawing = (event) => {

        if (!canEdit || !drawingRef.current) return;

        const item = drawingRef.current;
        const point = getPoint(event);

        if (
            item.tool === "pen" ||
            item.tool === "eraser"
        ) {

            if (item.points.length < 5000) {
                item.points.push(point);
            }

        } else {

            item.points = [
                item.points[0],
                point
            ];
        }

        renderBoard(item);
    };

    const stopDrawing = () => {

        if (!drawingRef.current) return;

        const item = drawingRef.current;

        drawingRef.current = null;

        if (canEdit) {
            send("draw", item);
        }

        renderBoard();
    };

    const downloadBoard = () => {

        const link = document.createElement("a");

        link.download = "ConnectSphere-Whiteboard.png";

        link.href =
            canvasRef.current.toDataURL("image/png");

        link.click();
    };

    const toggleFullscreen = async () => {

        try {

            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await containerRef.current.requestFullscreen();
            }

        } catch (error) {
            console.error(error);
        }
    };

    const tools = [
        { id: "pen", name: "Pen", icon: <EditIcon /> },
        { id: "eraser", name: "Eraser", icon: <AutoFixNormalIcon /> },
        { id: "line", name: "Line", icon: <HorizontalRuleIcon /> },
        { id: "rect", name: "Rectangle", icon: <CropSquareIcon /> },
        { id: "circle", name: "Circle", icon: <RadioButtonUncheckedIcon /> },
        { id: "text", name: "Text", icon: <TextFieldsIcon /> },
        { id: "note", name: "Sticky note", icon: <StickyNote2Icon /> }
    ];

    return (

        <div
            className="cs-whiteboard"
            ref={containerRef}
        >

            <div className="cs-wb-header">

                <div>
                    <h3>ConnectSphere Whiteboard</h3>

                    <span>
                        {board.locked
                            ? "Host-only editing"
                            : "Collaborative whiteboard"}
                    </span>
                </div>

                <div className="cs-wb-actions">

                    {isHost && (

                        <button
                            title="Change editing permission"
                            onClick={() => send("lock")}
                        >
                            {board.locked
                                ? <LockIcon />
                                : <LockOpenIcon />}
                        </button>

                    )}

                    <button
                        title="Fullscreen"
                        onClick={toggleFullscreen}
                    >
                        <FullscreenIcon />
                    </button>

                    <button
                        title="Download whiteboard"
                        onClick={downloadBoard}
                    >
                        <DownloadIcon />
                    </button>

                    <button
                        title="Hide whiteboard"
                        onClick={onHide}
                    >
                        <CloseIcon />
                    </button>

                </div>

            </div>

            <div className="cs-wb-body">

                <div className="cs-wb-toolbar">

                    {tools.map(item => (

                        <button
                            key={item.id}
                            title={item.name}
                            disabled={!canEdit}
                            className={
                                tool === item.id
                                    ? "cs-wb-active"
                                    : ""
                            }
                            onClick={() => setTool(item.id)}
                        >
                            {item.icon}
                        </button>

                    ))}

                    <hr />

                    <input
                        type="color"
                        title="Drawing colour"
                        value={color}
                        disabled={!canEdit}
                        onChange={e => setColor(e.target.value)}
                    />

                    <select
                        title="Pen thickness"
                        value={width}
                        disabled={!canEdit}
                        onChange={e =>
                            setWidth(Number(e.target.value))
                        }
                    >
                        <option value={2}>Thin</option>
                        <option value={4}>Normal</option>
                        <option value={8}>Thick</option>
                        <option value={15}>Bold</option>
                    </select>

                    <hr />

                    <button
                        title="Undo"
                        disabled={!canEdit}
                        onClick={() => send("undo")}
                    >
                        <UndoIcon />
                    </button>

                    <button
                        title="Redo"
                        disabled={!canEdit}
                        onClick={() => send("redo")}
                    >
                        <RedoIcon />
                    </button>

                    {isHost && (

                        <button
                            title="Clear whiteboard"
                            onClick={() => {

                                if (
                                    window.confirm(
                                        "Clear the whiteboard for everyone?"
                                    )
                                ) {
                                    send("clear");
                                }

                            }}
                        >
                            <DeleteOutlineIcon />
                        </button>

                    )}

                </div>

                <div className="cs-wb-workspace">

                    {(tool === "text" || tool === "note") && (

                        <input
                            className="cs-wb-text"
                            placeholder="Enter text, then click on the board"
                            value={text}
                            disabled={!canEdit}
                            onChange={e => setText(e.target.value)}
                            maxLength={500}
                        />

                    )}

                    <canvas
                        ref={canvasRef}
                        width={1600}
                        height={900}
                        onPointerDown={startDrawing}
                        onPointerMove={moveDrawing}
                        onPointerUp={stopDrawing}
                        onPointerCancel={() => {
                            drawingRef.current = null;
                            renderBoard();
                        }}
                        style={{
                            cursor: !canEdit
                                ? "not-allowed"
                                : tool === "text"
                                    ? "text"
                                    : "crosshair"
                        }}
                    />

                </div>

            </div>

            <div className="cs-wb-footer">

                <span>
                    {canEdit
                        ? "● Editing enabled"
                        : "🔒 View only"}
                </span>

                {isHost && (

                    <button
                        className="cs-wb-end"
                        onClick={() => send("close")}
                    >
                        End whiteboard for everyone
                    </button>

                )}

            </div>

        </div>
    );
}
