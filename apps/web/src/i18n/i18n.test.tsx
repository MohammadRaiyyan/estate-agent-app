import { screen } from "@testing-library/dom";
import { useContext } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { renderUI } from "../testing/render.tsx";
import { I18nContext, I18nProvider } from "./i18n.tsx";

function Probe() {
  const i18n = useContext(I18nContext);
  return <p>{i18n.t("app.language")}</p>;
}

const mount = () =>
  renderUI(() => (
    <I18nProvider>
      <Probe />
    </I18nProvider>
  ));

describe("I18nProvider", () => {
  it("restores the language the user picked last time", async () => {
    localStorage.setItem("haven.locale", "es");
    mount();
    await vi.waitFor(() => expect(document.documentElement.lang).toBe("es"));
    expect(screen.getByText("Idioma")).toBeTruthy();
  });

  it("otherwise follows the browser's languages", async () => {
    vi.stubGlobal("navigator", { ...navigator, languages: ["ar-EG", "en-US"] });
    mount();
    await vi.waitFor(() => expect(document.documentElement.dir).toBe("rtl"));
  });
});
