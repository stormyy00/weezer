import { Mail } from "lucide-react";
import { CiGlobe } from "react-icons/ci";
import {
	FaDiscord,
	FaInstagram,
	FaLinkedin,
	FaTiktok,
	FaYoutube,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { IoLogoFacebook } from "react-icons/io";

export const SOCIALS: Record<string, React.ComponentType> = {
	instagram: FaInstagram,
	facebook: IoLogoFacebook,
	twitter: FaXTwitter,
	linkedin: FaLinkedin,
	youtube: FaYoutube,
	website: CiGlobe,
	tiktok: FaTiktok,
	discord: FaDiscord,
	email: Mail,
};
