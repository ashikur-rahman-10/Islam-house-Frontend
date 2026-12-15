// What the site shows when Settings have not loaded yet (and the starting point for a fresh install = a book shop).
export const DEFAULT_CATALOG = {
    preset: "books",
    itemName: "Book", itemNamePlural: "Books",
    creatorLabel: "Author", creatorLabelPlural: "Authors",
    translatorLabel: "Translator", translatorLabelPlural: "Translators",
    editorLabel: "Editor", editorLabelPlural: "Editors",
    publisherLabel: "Publisher", publisherLabelPlural: "Publishers",
    categoryLabel: "Category", categoryLabelPlural: "Categories",
    codeLabel: "ISBN",
    showCreator: true, showTranslator: true, showEditor: false, showPublisher: true, showCode: true,
    showPages: true, showBinding: true, showEdition: true, showLanguage: true,
    trackExpiry: false, expiryWarnDays: 90, customFields: [],
};
export const DEFAULT_THEME = { primary: "#0b8043", accent: "#f0bb3b", radius: "soft" };
export const DEFAULT_SITE = {
    tagline: "Authentic books delivered across Bangladesh",
    footerAbout: "",
    slides: [
        { title: "Authentic books", text: "Carefully published, delivered across Bangladesh.", cta: "Browse all books", to: "/books" },
        { title: "Special offers", text: "Save on selected titles while stock lasts.", cta: "See offers", to: "/books?offers=true" },
        { title: "New arrivals", text: "The latest books, fresh on the shelf.", cta: "See what's new", to: "/books?sort=newest" },
    ],
    features: [
        { icon: "cod", title: "Cash on delivery", text: "Pay when you receive" },
        { icon: "shield", title: "Genuine products", text: "Directly from the source" },
        { icon: "truck", title: "Fast delivery", text: "All over Bangladesh" },
        { icon: "return", title: "Easy returns", text: "If something is wrong" },
    ],
};

export const mergeSettings = (data) => ({
    ...data,
    company: { name: "Islam House Publications", address: "", phone: "", logoUrl: "", ...data?.company },
    site: { ...DEFAULT_SITE, ...data?.site },
    theme: { ...DEFAULT_THEME, ...data?.theme },
    catalog: { ...DEFAULT_CATALOG, ...data?.catalog },
    paymentMethods: data?.paymentMethods || {},
});

// words used on screen, taken from the chosen shop type ("Book"/"Medicine"/"Product" ...)
export const labelsOf = (c) => ({
    item: c.itemName, items: c.itemNamePlural, itemLower: c.itemName.toLowerCase(), itemsLower: c.itemNamePlural.toLowerCase(),
    creator: c.creatorLabel, creators: c.creatorLabelPlural,
    translator: c.translatorLabel, translators: c.translatorLabelPlural,
    editor: c.editorLabel || "Editor", editors: c.editorLabelPlural || "Editors",
    publisher: c.publisherLabel, publishers: c.publisherLabelPlural,
    category: c.categoryLabel, categories: c.categoryLabelPlural,
    code: c.codeLabel,
});
