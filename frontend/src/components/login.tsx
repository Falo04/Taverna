import { useTranslation } from "react-i18next";
import { ChefHatIcon, ShieldCheckIcon } from "lucide-react";
import { ButtonLink } from "@/components/ui/button.tsx";
import { Card } from "@/components/ui/card.tsx";
import { Heading } from "@/components/ui/heading.tsx";

/**
 * The sign-in screen, shown without the app shell; single sign-on is the only way in
 */
export function Login() {
    const [t] = useTranslation("login");

    return (
        <div className={"bg-sidebar grid min-h-dvh place-items-center p-4"}>
            <Card className={"w-full max-w-sm items-center gap-8 rounded-2xl px-6 py-10 shadow-sm sm:px-8"}>
                <div className={"flex flex-col items-center gap-3 text-center"}>
                    <ChefHatIcon className={"text-primary size-8"} />
                    <Heading className={"text-[28px] font-medium"}>{t("heading.title")}</Heading>
                </div>
                <ButtonLink href={"/api/frontend/v1/oidc/begin-login"} className={"h-12 w-full gap-2"}>
                    <ShieldCheckIcon className={"size-[18px]"} />
                    {t("button.sign-in-with-sso")}
                </ButtonLink>
            </Card>
        </div>
    );
}
