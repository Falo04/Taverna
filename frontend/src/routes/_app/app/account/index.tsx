import { useId, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate, useRouteContext } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
    ChevronRightIcon,
    GlobeIcon,
    KeyRoundIcon,
    LogOutIcon,
    MonitorIcon,
    MoonIcon,
    ShieldCheckIcon,
    SunIcon,
    TypeIcon,
} from "lucide-react";
import React from "react";
import { useGetMe, useLogout } from "@/api/generated/endpoints.ts";
import { GreyedOut } from "@/components/greyed-out.tsx";
import HeadingLayout from "@/components/layouts/heading-layout.tsx";
import { APP_NAV } from "@/components/shell/app-nav.ts";
import { Avatar, AvatarFallback } from "@/components/ui/avatar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Card } from "@/components/ui/card.tsx";
import { SectionHeading } from "@/components/ui/heading.tsx";
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemSeparator,
    ItemTitle,
} from "@/components/ui/item.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import type { ThemeChoice } from "@/theme.ts";
import { initials } from "@/utils/initials.ts";

/** The languages the app is translated into */
type Language = "de" | "en";

/**
 * The account page: the profile from the sign-in provider, links to the library, appearance, language and sign out; every change applies at once
 */
function AccountPage() {
    const [t, i18n] = useTranslation("account");
    const [tg] = useTranslation();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const logout = useLogout();
    const { data: account } = useGetMe();
    const { theme } = useRouteContext({ from: "__root__" });

    const themeChoice = useSyncExternalStore(theme.subscribe, theme.choice);
    const language: Language = i18n.language?.startsWith("de") ? "de" : "en";

    const appearanceId = useId();
    const languageId = useId();

    return (
        <HeadingLayout
            heading={t("heading.title")}
            breadcrumbs={[{ label: t("heading.title") }]}
            className={"mx-auto max-w-2xl"}
        >
            <div className={"flex flex-col"}>
                <Item variant={"outline"} className={"bg-card rounded-2xl shadow-sm"}>
                    <ItemMedia>
                        <Avatar className={"size-14"}>
                            <AvatarFallback
                                className={
                                    "bg-primary/10 text-primary dark:bg-primary/15 font-serif text-xl font-medium tabular-nums"
                                }
                            >
                                {initials(account?.name ?? "", account?.email)}
                            </AvatarFallback>
                        </Avatar>
                    </ItemMedia>
                    <ItemContent>
                        <ItemTitle className={"text-base"}>{account?.name}</ItemTitle>
                        <ItemDescription className={"truncate"}>{account?.email}</ItemDescription>
                    </ItemContent>
                    <ItemActions>
                        <GreyedOut>
                            <Button variant={"outline"} size={"sm"}>
                                {t("button.edit")}
                            </Button>
                        </GreyedOut>
                    </ItemActions>
                </Item>

                <SectionHeading>{tg("heading.library")}</SectionHeading>
                <Card className={"gap-0 py-0"}>
                    {APP_NAV.filter((entry) => entry.group === "library" && entry.to !== undefined).map(
                        ({ id, label, Icon, to }, idx) => (
                            <React.Fragment key={id}>
                                {idx > 0 && <ItemSeparator />}
                                <Item size={"sm"} className={"rounded-none"} render={<Link to={to} />}>
                                    <ItemMedia>
                                        <Icon className={"text-muted-foreground size-[18px]"} />
                                    </ItemMedia>
                                    <ItemContent>
                                        <ItemTitle>{tg(label)}</ItemTitle>
                                    </ItemContent>
                                    <ItemActions>
                                        <ChevronRightIcon className={"text-muted-foreground size-4"} />
                                    </ItemActions>
                                </Item>
                            </React.Fragment>
                        ),
                    )}
                </Card>

                <SectionHeading id={appearanceId}>{t("heading.appearance")}</SectionHeading>
                <ToggleGroup
                    aria-labelledby={appearanceId}
                    variant={"segmented"}
                    value={[themeChoice]}
                    onValueChange={([choice]) => choice && theme.setChoice(choice as ThemeChoice)}
                    className={"grid w-full grid-cols-3"}
                >
                    <ToggleGroupItem value={"light"} className={"h-16 flex-col gap-1 text-[13px] [&_svg]:size-[18px]"}>
                        <SunIcon />
                        {t("label.light")}
                    </ToggleGroupItem>
                    <ToggleGroupItem value={"dark"} className={"h-16 flex-col gap-1 text-[13px] [&_svg]:size-[18px]"}>
                        <MoonIcon />
                        {t("label.dark")}
                    </ToggleGroupItem>
                    <ToggleGroupItem value={"system"} className={"h-16 flex-col gap-1 text-[13px] [&_svg]:size-[18px]"}>
                        <MonitorIcon />
                        {t("label.system")}
                    </ToggleGroupItem>
                </ToggleGroup>

                <SectionHeading>{t("heading.sign-in")}</SectionHeading>
                <Card className={"gap-0 py-0"}>
                    <Item size={"sm"}>
                        <ItemMedia>
                            <ShieldCheckIcon className={"text-muted-foreground size-[18px]"} />
                        </ItemMedia>
                        <ItemContent>
                            <ItemTitle>{t("label.single-sign-on")}</ItemTitle>
                        </ItemContent>
                        <ItemActions className={"text-muted-foreground text-[13px]"}>
                            <span className={"size-2 rounded-full bg-emerald-600 dark:bg-emerald-400"} />
                            {t("label.connected")}
                        </ItemActions>
                    </Item>
                    <ItemSeparator />
                    <GreyedOut className={"flex w-full"}>
                        <Item size={"sm"} className={"w-full rounded-none"} render={<button type={"button"} />}>
                            <ItemMedia>
                                <KeyRoundIcon className={"text-muted-foreground size-[18px]"} />
                            </ItemMedia>
                            <ItemContent>
                                <ItemTitle>{t("label.password")}</ItemTitle>
                            </ItemContent>
                            <ItemActions>
                                <ChevronRightIcon className={"text-muted-foreground size-4"} />
                            </ItemActions>
                        </Item>
                    </GreyedOut>
                </Card>

                <SectionHeading>{t("heading.preferences")}</SectionHeading>
                <Card className={"gap-0 py-0"}>
                    <Item size={"sm"}>
                        <ItemMedia>
                            <GlobeIcon className={"text-muted-foreground size-[18px]"} />
                        </ItemMedia>
                        <ItemContent>
                            <ItemTitle id={languageId}>{t("heading.language")}</ItemTitle>
                        </ItemContent>
                        <ItemActions>
                            <ToggleGroup
                                aria-labelledby={languageId}
                                variant={"segmented"}
                                value={[language]}
                                onValueChange={([next]) => next && void i18n.changeLanguage(next)}
                            >
                                <ToggleGroupItem value={"de"} className={"px-3"}>
                                    {t("label.deutsch")}
                                </ToggleGroupItem>
                                <ToggleGroupItem value={"en"} className={"px-3"}>
                                    {t("label.english")}
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </ItemActions>
                    </Item>
                    <ItemSeparator />
                    <GreyedOut className={"flex w-full"}>
                        <Item size={"sm"} className={"w-full rounded-none"} render={<button type={"button"} />}>
                            <ItemMedia>
                                <TypeIcon className={"text-muted-foreground size-[18px]"} />
                            </ItemMedia>
                            <ItemContent>
                                <ItemTitle>{t("label.text-size")}</ItemTitle>
                            </ItemContent>
                            <ItemActions className={"text-muted-foreground"}>
                                {t("label.text-size-default")}
                                <ChevronRightIcon className={"size-4"} />
                            </ItemActions>
                        </Item>
                    </GreyedOut>
                </Card>

                <Button
                    variant={"ghost"}
                    size={"lg"}
                    onClick={async () => {
                        await logout.mutateAsync();
                        queryClient.clear();
                        await navigate({ to: "/" });
                    }}
                    className={"text-destructive hover:text-destructive mt-6 self-start"}
                >
                    <LogOutIcon />
                    {t("button.sign-out")}
                </Button>
            </div>
        </HeadingLayout>
    );
}

export const Route = createFileRoute("/_app/app/account/")({
    component: AccountPage,
});
