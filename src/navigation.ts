import type { InjectionKey, Ref } from 'vue';
import type { ChapterId, Language } from './types';
export const chapter_ids: ChapterId[] = ['about', 'experiences', 'demos', 'publications', 'contact'];
export function parseHash(hash: string): ChapterId {
    if (hash.startsWith('#demos/')) return 'demos';
    const chapter_id = hash.slice(1);
    return chapter_ids.includes(chapter_id as ChapterId) ? chapter_id as ChapterId : 'about';
}
export function detectDefaultLanguage(): Language {
    try {
        const offset = -new Date().getTimezoneOffset();
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (offset === 480 || ['Asia/Shanghai', 'Asia/Beijing', 'Asia/Chongqing', 'Asia/Harbin', 'Asia/Urumqi'].includes(timezone)) return 'zh';
    } catch { /* Default to English if timezone detection is unavailable. */ }
    return 'en';
}

export const collapse_key: InjectionKey<Ref<number>> = Symbol('collapse-sections');
