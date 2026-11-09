import profile_json from '../content/profile.json';
import about_json from '../content/about.json';
import experiences_json from '../content/experiences.json';
import publications_json from '../content/publications.json';
import demos_json from '../content/demos.json';
import contact_json from '../content/contact.json';
import type { Profile, About, Experiences, Publications, Demos, Contact } from './types';

export const profile: Profile = profile_json;
export const about: About = about_json;
export const experiences: Experiences = experiences_json;
export const publications: Publications = publications_json;
export const demos: Demos = demos_json;
export const contact: Contact = contact_json;
