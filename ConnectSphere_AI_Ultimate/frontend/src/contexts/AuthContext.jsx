import axios from "axios";
import httpStatus from "http-status";
import {
    createContext,
    useContext,
    useState
} from "react";

import { useNavigate } from "react-router-dom";
import server from "../environment";

export const AuthContext = createContext({});

const client = axios.create({
    baseURL: `${server}/api/v1/users`
});

export const AuthProvider = ({ children }) => {

    const authContext = useContext(AuthContext);

    const [userData, setUserData] =
        useState(authContext);

    const router = useNavigate();

    const handleRegister = async (
        name,
        username,
        password,
        email
    ) => {
        const request = await client.post("/register", {
            name,
            username,
            password,
            email
        });

        return request.data.message;
    };

    const handleLogin = async (username, password) => {

        const request = await client.post("/login", {
            username,
            password
        });

        if (request.status === httpStatus.OK) {

            localStorage.setItem(
                "token",
                request.data.token
            );

            router("/home");
        }
    };

    const handleForgotPassword = async (email) => {

        const request = await client.post(
            "/forgot-password",
            { email }
        );

        return request.data.message;
    };

    const handleResetPassword = async (
        token,
        password
    ) => {

        const request = await client.post(
            "/reset-password",
            { token, password }
        );

        return request.data.message;
    };

    const getHistoryOfUser = async () => {

        const request = await client.get(
            "/get_all_activity",
            {
                params: {
                    token: localStorage.getItem("token")
                }
            }
        );

        return request.data;
    };

    const addToUserHistory = async (meetingCode) => {

        return await client.post(
            "/add_to_activity",
            {
                token: localStorage.getItem("token"),
                meeting_code: meetingCode
            }
        );
    };

    const data = {
        userData,
        setUserData,
        handleRegister,
        handleLogin,
        handleForgotPassword,
        handleResetPassword,
        getHistoryOfUser,
        addToUserHistory
    };

    return (
        <AuthContext.Provider value={data}>
            {children}
        </AuthContext.Provider>
    );
};