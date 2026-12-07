export default function AppLogo() {
    return (
        <>
            <img
                src="/mixasian-logo.png"
                alt="Mixasian Publish"
                className="max-h-8 w-[145px] max-w-full object-contain group-data-[collapsible=icon]:hidden"
            />
            <span className="hidden size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground group-data-[collapsible=icon]:flex">
                M<span className="sr-only">ixasian Publish</span>
            </span>
        </>
    );
}
