import Login from "../components/loginPage";

const SignupPage = () => <Login initialMode="signup" />;

export default SignupPage;

export const getStaticProps = () => ({ props: { disableWebsiteTheming: true, title: "Project Kandi - Sign Up" } });
