export interface PersonalInfo {
  name: string;
  title: string;
  avatar: string;
  phone: string;
  email: string;
  birthday: string;
  location: string;
  socialLinks: SocialLink[];
}

export interface SocialLink {
  platform: string;
  url: string;
  icon: string;
}

export interface Service {
  icon: string;
  title: string;
  description: string;
}

export interface Testimonial {
  name: string;
  avatar: string;
  text: string;
  rating: number;
}

export interface EducationItem {
  title: string;
  institution: string;
  period: string;
  description?: string;
}

export interface ExperienceItem {
  title: string;
  company: string;
  period: string;
  description: string;
}

export interface Skill {
  name: string;
  percentage: number;
}

export interface Project {
  id: number;
  title: string;
  category: string;
  image: string;
  link: string;
  description: string;
}

export interface BlogPost {
  id: number;
  title: string;
  date: string;
  category: string;
  image: string;
  excerpt: string;
  content: string;
}

export interface Portfolio {
  personalInfo: PersonalInfo;
  summary: string;
  services: Service[];
  testimonials: Testimonial[];
  educations: EducationItem[];
  experiences: ExperienceItem[];
  skills: Skill[];
  projects: Project[];
  blogPosts: BlogPost[];
}