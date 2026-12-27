import * as React from "react";

/** The screen width in pixels below which the layout switches to its mobile design */
const MOBILE_BREAKPOINT: number = 768;

/**
 * Determines if the current screen is mobile.
 *
 * @returns Whether the screen is narrower than {@link MOBILE_BREAKPOINT}
 */
export function useIsMobile(): boolean {
    const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined);

    React.useEffect(() => {
        const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
        const onChange = () => {
            setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        };
        mql.addEventListener("change", onChange);
        setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        return () => mql.removeEventListener("change", onChange);
    }, []);

    return !!isMobile;
}
