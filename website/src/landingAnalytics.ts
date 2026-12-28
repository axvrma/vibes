const landing = "https://vibes.axvrma.com/";
type TagWindow = Window & {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
};

export function startLandingAnalytics(value?: string) {
  const id = value?.trim();
  const w = window as TagWindow;
  const onLanding = () => w.location.origin + "/" === landing && w.location.pathname === "/";
  if (!id || !/^G-[A-Z0-9]{10}$/.test(id) || !onLanding()) return;

  if (document.getElementById("landing-ga")) return;
  w.dataLayer ??= [];
  w.gtag ??= function () {
    // Google tag distinguishes commands from data by their Arguments object.
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer?.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", id, { send_page_view: false });
  w.gtag("event", "page_view", {
    send_to: id,
    page_location: landing,
    page_title: document.title,
    page_referrer: document.referrer ? new URL(document.referrer).origin : "",
  });
  const script = document.createElement("script");
  script.id = "landing-ga";
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
  document.head.appendChild(script);
}
