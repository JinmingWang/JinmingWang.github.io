export type Language = 'en' | 'zh';
export type LocalizedText = Record<Language, string>;
export type ChapterId = 'about' | 'experiences' | 'demos' | 'publications' | 'contact';
export interface Profile { name: LocalizedText; profilePicture: string }
export interface About {
    title: LocalizedText; greeting: LocalizedText; role: LocalizedText; affiliation: LocalizedText;
    overview: LocalizedText; bio: LocalizedText[]; interests: LocalizedText;
    topics: { title: LocalizedText; description: LocalizedText }[];
}
export interface ExperienceItem { title: LocalizedText; meta: LocalizedText; description: LocalizedText }
export interface Project extends ExperienceItem { repository?: string; contributions: LocalizedText; outcomes: LocalizedText }
export interface Experiences { title: LocalizedText; sections: { title: LocalizedText; items?: ExperienceItem[]; projects?: Project[] }[] }
export interface Publication { title: LocalizedText; url: string; meta: LocalizedText; image: string; abstract: LocalizedText }
export interface Publications { title: LocalizedText; publications: Publication[] }
export interface DemoSection { id: string; topic: LocalizedText; hint: LocalizedText; title: LocalizedText; explanation: LocalizedText; demoScript: string }
export interface Demos { title: LocalizedText; sections: DemoSection[] }
export interface Contact { title: LocalizedText; 'email 1': string; 'email 2': string; 'email 3': string; wechat: string; profiles: { name: string; url: string }[] }
export interface DemoInstance { updateLanguage(language: Language): void; dispose(): void }
export interface DemoOptions { container: HTMLElement; language: Language; onError(): void }
export interface DemoModule { createDemo(options: DemoOptions): DemoInstance }
