import { useLayoutEffect, useRef } from "react"

import { translateArabic, translateEnglish, type Language } from "./i18n"

type TranslationRecord = {
  source: string

  translated: string
}

export function useArabicLocalization(language: Language) {
  const textRecords = useRef(new WeakMap<Text, TranslationRecord>())

  const attributeRecords = useRef(
    new WeakMap<Element, Map<string, TranslationRecord>>(),
  )

  useLayoutEffect(() => {
    const root = document.getElementById("root")

    if (!root) return

    document.documentElement.lang = language

    document.documentElement.dir = language === "ar" ? "rtl" : "ltr"

    const translateText = (node: Text) => {
      const current = node.nodeValue ?? ""

      let record = textRecords.current.get(node)

      if (!record || current !== record.translated) {
        record = { source: current, translated: current }

        textRecords.current.set(node, record)
      }

      const translated =
        language === "ar"
          ? translateArabic(record.source)
          : language === "en"
            ? translateEnglish(record.source)
            : record.source

      if (current !== translated) node.nodeValue = translated

      record.translated = translated
    }

    const translateAttribute = (element: Element, name: string) => {
      const current = element.getAttribute(name)
      if (current === null) return

      if (name === "value" && !(element instanceof HTMLInputElement)) return

      let records = attributeRecords.current.get(element)

      if (!records) {
        records = new Map()

        attributeRecords.current.set(element, records)
      }

      let record = records.get(name)

      if (!record || current !== record.translated) {
        record = { source: current, translated: current }

        records.set(name, record)
      }

      const translated =
        language === "ar"
          ? translateArabic(record.source)
          : language === "en"
            ? translateEnglish(record.source)
            : record.source

      if (current !== translated) element.setAttribute(name, translated)
      if (
        name === "value" &&
        element instanceof HTMLInputElement &&
        (element.value === record.source || element.value === record.translated)
      ) {
        element.value = translated
      }
      record.translated = translated
    }

    const translatePage = () => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)

      let node = walker.nextNode()

      while (node) {
        translateText(node as Text)

        node = walker.nextNode()
      }

      root
        .querySelectorAll(
          "[placeholder], [aria-label], [title], [alt], input[value]",
        )
        .forEach((element) => {
          for (const name of [
            "placeholder",
            "aria-label",
            "title",
            "alt",
            "value",
          ]) {
            translateAttribute(element, name)
          }
        })
    }

    translatePage()

    const observer = new MutationObserver(translatePage)

    observer.observe(root, {
      attributes: true,

      attributeFilter: ["placeholder", "aria-label", "title", "alt", "value"],

      characterData: true,

      childList: true,

      subtree: true,
    })

    localStorage.setItem("hirina-language", language)

    return () => observer.disconnect()
  }, [language])
}
