/**
 * ┌─────────────────────────────────────────────────────┐
 * │  OutletData Model                                   │
 * │  라우터 아웃렛 데이터 타입 정의                            │
 * └────────────────────────────────────────────────────┘
 */

import { inject, Signal } from "@angular/core";
import { ROUTER_OUTLET_DATA } from "@angular/router";

/** 레이아웃 종류 */
export type LayoutType =
    | 'default'     // 기본
    | 'full'        // 풀스크린
    | 'sidebar'     // 사이드바 포함
    | 'prayer'      // 예불
    | 'writing'     // 사경 (일필)
    | 'dharma'      // 법문
    | 'gallery';    // 갤러리

/** 테마 종류 */
export type ThemeType = 'light' | 'dark' | 'sepia';

/** 아웃렛 데이터 인터페이스 */
export interface OutletData {
    layout: LayoutType;
    title?: string;
    ko?: string;
    hj?: string;
    en?: string;
    theme?: ThemeType;
    textColor?: string;
    showLeft?: boolean;
    showHeader?: boolean;
    showFooter?: boolean;
    meta?: {
        description?: string;
        keywords?: string;
        ogImage?: string;
    }

    /** 배경 설정: 이미지 경로를 직접 넘겨서 배경을 바꾸고 싶을 때 */
    backgroundImage?: string;

    /** 페이지별 배경 */
    background?: {
        color?: string;
        image?: string;
        blur?: boolean;
    }

    /** 플로팅 버튼 (글쓰기, 스크롤탑 등) */
    fab?: {
        show: boolean;
        icon?: string;
        actin?: 'scroll-top' | 'create' | 'share'
    }

    /** 하단 탭바 표시 여부 (모바일) */
    showTabBar?: boolean;

    /** 2. 뒤로가기 버튼 표시 */
    showBackButton?: boolean;

    /** 3. 스크롤 모드: 특정 페이지는 스크롤 없이 고정하고 싶을 때 (예: 지도, 풀스크린 갤러리) */
    scrollable?: boolean;

    /** 4. 컨테이너 너비: 'narrow'(독서용), 'wide'(목록용), 'full' 등으로 본문 폭 조절 */
    contentWidth?: 'narrow' | 'standard' | 'wide' | 'full';

    /** 5. 애니메이션 타입: 페이지마다 전환 효과를 다르게 주고 싶을 때 (slide, fade, zoom) */
    animation?: 'default' | 'slide' | 'zoom' | 'fade' | 'none';
    icon?: string;
}

/** 기본값 */
export const DEFAULT_OUTLET_DATA: OutletData = {
    layout: 'default',
    theme: 'light',
    showHeader: true,
    showFooter: true,
    showLeft: true
};

/**
 * 사용법:
 *   outletData = injectOutletData();
 *   * 템플릿에서: outletData().layout *
 *   * 템플릿에서: outletData().title *
 */
export function injectOutletData(): Signal<OutletData> {
    return inject(ROUTER_OUTLET_DATA) as Signal<OutletData>;
}
