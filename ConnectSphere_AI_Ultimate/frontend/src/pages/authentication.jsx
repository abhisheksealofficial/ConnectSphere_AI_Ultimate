import React, { useContext, useState } from "react";

import {
    Box,
    Button,
    TextField,
    Typography,
    Alert,
    Stack,
    InputAdornment,
    IconButton,
    Paper
} from "@mui/material";

import {
    Visibility,
    VisibilityOff,
    Videocam,
    ArrowBack
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";

export default function Authentication() {

    const token = new URLSearchParams(
    window.location.search
).get("reset");

    const [mode, setMode] = useState(
        token ? "reset" : "login"
    );

    const [fields, setFields] = useState({
        name: "",
        username: "",
        email: "",
        password: "",
        confirm: ""
    });

    const [show, setShow] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const {
        handleLogin,
        handleRegister,
        handleForgotPassword,
        handleResetPassword
    } = useContext(AuthContext);

    const navigate = useNavigate();

    const changeMode = (next) => {

        setMode(next);
        setError("");
        setMessage("");

        setFields(previous => ({
            ...previous,
            password: "",
            confirm: ""
        }));

        if (token) {
            navigate("/auth", { replace: true });
        }
    };

    const submit = async (event) => {

        event.preventDefault();

        setError("");
        setMessage("");
        setBusy(true);

        try {

            if (mode === "login") {

                await handleLogin(
                    fields.username.trim(),
                    fields.password
                );
            }

            if (
                mode === "register" ||
                mode === "reset"
            ) {

                if (
                    fields.password !== fields.confirm
                ) {
                    throw new Error(
                        "Passwords do not match."
                    );
                }

                if (fields.password.length < 8) {
                    throw new Error(
                        "Password must contain at least 8 characters."
                    );
                }

                const response =
                    mode === "register"

                    ? await handleRegister(
                        fields.name,
                        fields.username,
                        fields.password,
                        fields.email
                    )

                    : await handleResetPassword(
                        token,
                        fields.password
                    );

                changeMode("login");
                setMessage(response);
            }

            if (mode === "forgot") {

                const response =
                    await handleForgotPassword(
                        fields.email
                    );

                setMessage(response);
            }

        } catch (error) {

            setError(
                error.response?.data?.message ||
                error.message ||
                "Something went wrong."
            );

        } finally {

            setBusy(false);
        }
    };

    const field = (
        key,
        label,
        type = "text",
        autoComplete = "off"
    ) => (

        <TextField
            key={key}
            fullWidth
            required
            label={label}
            type={type}
            autoComplete={autoComplete}
            value={fields[key]}
            disabled={busy}

            onChange={event =>
                setFields(previous => ({
                    ...previous,
                    [key]: event.target.value
                }))
            }

            InputProps={
                key === "password"
                    ? {
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconButton
                                    aria-label={
                                        show
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    onClick={() =>
                                        setShow(!show)
                                    }
                                >
                                    {show
                                        ? <VisibilityOff />
                                        : <Visibility />
                                    }
                                </IconButton>
                            </InputAdornment>
                        )
                    }
                    : undefined
            }
        />
    );

    const titles = {
        login: "Welcome Back",
        register: "Create Your Account",
        forgot: "Forgot Password?",
        reset: "Create New Password"
    };

    return (

        <Box
            sx={{
                minHeight: "100vh",
                display: "grid",
                gridTemplateColumns: {
                    xs: "1fr",
                    md: "1fr 1fr"
                },
                backgroundColor: "#f1f5f9",
                textAlign: "left"
            }}
        >

            {/* LEFT SIDE */}

            <Box
                sx={{
                    background:
                        "linear-gradient(145deg, #101c39, #174a8b)",
                    color: "white",
                    padding: {
                        xs: 4,
                        md: 9
                    },
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    gap: 3
                }}
            >

                <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                >
                    <Videocam fontSize="large" />

                    <Typography
                        variant="h5"
                        fontWeight={700}
                    >
                        ConnectSphere AI
                    </Typography>
                </Stack>

                <Typography
                    variant="h2"
                    sx={{
                        fontSize: {
                            xs: 34,
                            md: 56
                        },
                        fontWeight: 800
                    }}
                >
                    Connect.
                    Collaborate.
                    Create.
                </Typography>

                <Typography
                    sx={{
                        color: "#cbdcf5",
                        fontSize: 18
                    }}
                >
                    Your intelligent video collaboration
                    platform for teams, classrooms
                    and communities.
                </Typography>

                <Typography
                    sx={{
                        color: "#cbdcf5"
                    }}
                >
                    HD Video Meetings • Live Chat •
                    Screen Sharing
                </Typography>

            </Box>

            {/* RIGHT SIDE */}

            <Box
                sx={{
                    display: "grid",
                    placeItems: "center",
                    padding: {
                        xs: 2,
                        sm: 5
                    }
                }}
            >

                <Paper
                    elevation={3}
                    sx={{
                        width: "100%",
                        maxWidth: 460,
                        padding: {
                            xs: 3,
                            sm: 5
                        },
                        borderRadius: 4,
                        boxSizing: "border-box"
                    }}
                >

                    <Stack
                        component="form"
                        onSubmit={submit}
                        spacing={2.5}
                    >

                       <Button
    type="button"
    startIcon={<ArrowBack />}
    onClick={() => navigate("/")}
    sx={{
        alignSelf: "flex-start",
        textTransform: "none",
        fontWeight: 600,
        color: "#2563eb",
        paddingLeft: 0
    }}
>
    Back to Home
</Button>

<Typography
    variant="h4"
    fontWeight={700}
>
    {titles[mode]}
</Typography>

                        <Typography color="text.secondary">

                            {mode === "forgot"

                                ? "Enter your registered email address."

                                : mode === "reset"

                                ? "Enter your new password."

                                : "Your meeting space awaits."
                            }

                        </Typography>

                        {mode === "register" &&
                            field(
                                "name",
                                "Full Name",
                                "text",
                                "name"
                            )
                        }

                        {(mode === "login" ||
                          mode === "register") &&

                            field(
                                "username",
                                "Username",
                                "text",
                                "username"
                            )
                        }

                        {(mode === "register" ||
                          mode === "forgot") &&

                            field(
                                "email",
                                "Email Address",
                                "email",
                                "email"
                            )
                        }

                        {mode !== "forgot" &&

                            field(
                                "password",
                                "Password",
                                show ? "text" : "password",
                                mode === "login"
                                    ? "current-password"
                                    : "new-password"
                            )
                        }

                        {(mode === "register" ||
                          mode === "reset") &&

                            field(
                                "confirm",
                                "Confirm Password",
                                "password",
                                "new-password"
                            )
                        }

                        {mode === "login" && (

                            <Button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                    changeMode("forgot")
                                }
                                sx={{
                                    alignSelf: "flex-end",
                                    textTransform: "none"
                                }}
                            >
                                Forgot Password?
                            </Button>

                        )}

                        {error && (
                            <Alert severity="error">
                                {error}
                            </Alert>
                        )}

                        {message && (
                            <Alert severity="success">
                                {message}
                            </Alert>
                        )}

                        <Button
                            type="submit"
                            variant="contained"
                            size="large"
                            disabled={busy}
                            sx={{
                                padding: 1.5,
                                borderRadius: 2
                            }}
                        >

                            {busy

                                ? "Please wait..."

                                : {
                                    login: "Sign In",
                                    register: "Create Account",
                                    forgot: "Send Reset Link",
                                    reset: "Reset Password"
                                }[mode]
                            }

                        </Button>

                        <Button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                                changeMode(
                                    mode === "login"
                                        ? "register"
                                        : "login"
                                )
                            }
                            sx={{
                                textTransform: "none"
                            }}
                        >

                            {mode === "login"

                                ? "New here? Create an account"

                                : "Back to Sign In"
                            }

                        </Button>

                        <Typography
                            variant="caption"
                            textAlign="center"
                            color="text.secondary"
                        >
                            © 2026 ConnectSphere AI
                        </Typography>

                    </Stack>

                </Paper>

            </Box>

        </Box>
    );
}