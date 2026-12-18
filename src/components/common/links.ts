export interface MenuItem {
  label: string;
  link?: string;
  links?: MenuItem[];
  className?: string;
}

export const links: MenuItem[] = [
  { label: "La tenuta", link: "/#tenuta" },
  { label: "La giornata", link: "/#giornata" },
  { label: "FAQ", link: "/#faq" },
];
