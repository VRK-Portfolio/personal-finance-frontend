import { Link } from "react-router";
import "./auth-sidebar.css";
import { Typography } from "@heroui/react";

const AuthSideBar = () => {
    return (
        <div className="cmp-auth-sidebar">
            <div className="cmp-auth-sidebar-logo">
                <Link to="/">
                    <img className="dark:hidden" src="/logo.png" alt="Logo" width="150" height="100" />
                    <img className="hidden dark:block" src="/logo-dark.png" alt="Logo" width="150" height="100" />
                </Link>
            </div>
            <div className="cmp-auth-sidebar-content">
                <Typography type="h1" className="cmp-auth-sidebar-title">Your Money. <br /> More perspective.</Typography>
                <Typography  className="cmp-auth-sidebar-description">
                    Income, spending and savings - <br /> a clearer picture, one month at a time.
                </Typography>
            </div>
            <img className="cmp-auth-sidebar-illustration" src="/registration-preview.svg" alt="Register Illustration" width="300" height="200" />
            <div className="cmp-auth-sidebar-footer">
                <Typography type="h5" className="mb-0 font-bold">Build a habit of financial clarity</Typography>
                <Typography className="text-sm">Start with the records. Make room for reflection</Typography>
            </div>
        </div>
    );
};

export default AuthSideBar;
