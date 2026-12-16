import { useContext } from "react";
import { LangContext } from "../Providers/LangProvider";

// const { t, lang, setLang } = useLang();  t("Today") -> "আজ" when Bangla is on
const useLang = () => useContext(LangContext);
export default useLang;
