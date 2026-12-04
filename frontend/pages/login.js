import Login from "../components/loginPage";

const LoginPage = () => {
    return <Login></Login>
}

export default LoginPage;
export const getStaticProps = () => ({ props: { disableWebsiteTheming: true, title: "Project Kandi - Log In" } });
