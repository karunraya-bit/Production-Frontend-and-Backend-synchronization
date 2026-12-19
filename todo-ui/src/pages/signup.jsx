import {useState, useContext} from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/apiClient";
import { AuthContext } from "../context/authContext";

export default function Signup() {
    const {login} = useContext(AuthContext);
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: ""
    });
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [name]: value
        }));
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage("");
        setIsSubmitting(true);
        try {
            await apiClient.post("/auth/signup", formData);
            const loginResponse = await apiClient.post("/auth/login", {
                identifier: formData.username,
                password: formData.password
            });
            if (!loginResponse.data?.token) {
                throw new Error("The server did not return an authentication token.");
            }
            login(loginResponse.data.token);
        }
        catch (error) {
            const response = error.response?.data;
            setErrorMessage(
                response?.errors?.join(" ")
                || response?.message
                || error.message
                || "Unable to create your account."
            );
        } finally {
            setIsSubmitting(false);
        }

    }

    return (
        <main className="auth-page">
            <section className="auth-panel" aria-labelledby="signup-title">
                <p className="app-kicker">TASKLINE WORKSPACE</p>
                <h1 id="signup-title">Create an account</h1>
                <p className="auth-intro">Sign up to start organizing your tasks.</p>
                {errorMessage && <p className="form-message" role="alert">{errorMessage}</p>}
                <form className="auth-form" onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="signup-username">Username:</label>
                    <input
                        autoComplete="username"
                        id="signup-username"
                        minLength={3}
                        maxLength={30}
                        pattern="[A-Za-z0-9_]+"
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div>
                    <label htmlFor="signup-email">Email:</label>
                    <input
                        autoComplete="email"
                        id="signup-email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div>
                    <label htmlFor="signup-password">Password:</label>
                    <input
                        autoComplete="new-password"
                        id="signup-password"
                        minLength={8}
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />
                </div>
                <button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Creating account..." : "Sign Up"}
                </button>
            </form>
                <p className="auth-switch">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </section>
        </main>
    );

}