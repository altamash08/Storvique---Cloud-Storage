import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import {
  ArrowUpDownIcon,
  BotIcon,
  GlobeIcon,
  LogOutIcon,
  MenuIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
  UserIcon,
} from "lucide-react";
import { Dropdown, DropdownItem } from "../ui/Dropdown";
import { SORT_OPTIONS } from "../../assets/assets";
import ChatInterface from "../chat/ChatInterface";

const Header = ({ onMobileMenuToggle }) => {
  const {
    user,
    logout,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    theme,
    toggleTheme,
    language,
    changeLanguage,
    t,
  } = useApp();
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 border-b-2 border-black bg-white flex items-center justify-between px-4 md:px-6 min-h-[60px]">
        {/* left */}
        <div className="flex items-center gap-4 flex-1 max-w-xl">
          <button
            type="button"
            onClick={onMobileMenuToggle}
            className="p-2 border-2 border-black bg-white hover:bg-black hover:text-white shadow-[2px_2px_0_black] transition-all duration-75 md:hidden flex items-center justify-center hover:shadow-none active:translate-y-[2px]"
          >
            <MenuIcon className="size-5" />
          </button>

          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none text-black">
              <SearchIcon className="size-3.5" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files and folders..."
              className="w-full border-2 border-black py-2 px-10 bg-white text-sm font-normal outline-none focus:bg-yellow-400 focus:border-orange-600 focus:shadow-[3px_3px_0_black] transition-all font-mono"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 pr-2 flex items-center text-xs font-bold hover:text-orange-600 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          {/* AI Chatbot Button */}
          <button
            type="button"
            onClick={() => setIsChatOpen(true)}
            className="flex items-center gap-1.5 px-3 h-12 border-2 border-black bg-[var(--brutalist-accent)] hover:bg-green-600 text-white shadow-[2px_2px_0_black] transition-all duration-75 text-xs font-bold uppercase tracking-wide hover:shadow-none active:translate-y-[2px]"
          >
            <BotIcon className="w-4 h-4" />
            <span className="hidden sm:inline">{t("aiChat") || "AI Chat"}</span>
          </button>

          {/* Language Selector */}
          <Dropdown
            trigger={
              <button
                type="button"
                className="flex items-center gap-1.5 px-3 h-12 border-2 border-black bg-white hover:bg-black hover:text-white shadow-[2px_2px_0_black] transition-all duration-75 text-xs font-bold uppercase tracking-wide hover:shadow-none active:translate-y-[2px]"
              >
                <GlobeIcon className="w-3.5 h-3.5" />
                <span>{t("language")}</span>
              </button>
            }
          >
            <DropdownItem onClick={() => changeLanguage("en")}>
              English
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("zh")}>
              中文 (Mandarin)
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("hi")}>
              हिन्दी (Hindi)
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("es")}>
              Español
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("ar")}>
              العربية (Arabic)
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("fr")}>
              Français
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("bn")}>
              বাংলা (Bengali)
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("pt")}>
              Português
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("id")}>
              Bahasa Indonesia
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("ur")}>
              اردو (Urdu)
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("ru")}>
              Русский (Russian)
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("de")}>
              Deutsch (German)
            </DropdownItem>
            <DropdownItem onClick={() => changeLanguage("ja")}>
              日本語 (Japanese)
            </DropdownItem>
          </Dropdown>

          {/* Dark / Light Mode Toggle - Enhanced Brutalist Style */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? t("switchToLight") : t("switchToDark")}
            className={`theme-toggle-button relative flex items-center justify-center w-12 h-12 border-2 border-black transition-all duration-75
                    ${
                      theme === "dark"
                        ? "bg-black text-white hover:bg-gray-900 hover:border-white shadow-[3px_3px_0px_#ffffff]"
                        : "bg-white text-black hover:bg-gray-100 shadow-[3px_3px_0px_#000000]"
                    }`}
            style={{
              transform: theme === "dark" ? "rotate(180deg)" : "rotate(0deg)",
            }}
          >
            <span className="sr-only">
              {theme === "dark" ? t("lightMode") : t("darkMode")}
            </span>

            {/* Sun Icon - visible in dark mode */}
            <div
              className={`absolute transition-all duration-300 ${
                theme === "dark"
                  ? "opacity-100 scale-100 rotate-0 text-yellow-300"
                  : "opacity-0 scale-50 -rotate-90"
              }`}
            >
              <SunIcon className="w-5 h-5 sun-icon" />
            </div>

            {/* Moon Icon - visible in light mode */}
            <div
              className={`absolute transition-all duration-300 ${
                theme === "light"
                  ? "opacity-100 scale-100 rotate-0"
                  : "opacity-0 scale-50 rotate-90"
              }`}
            >
              <MoonIcon className="w-5 h-5 moon-icon" />
            </div>

            {/* Brutalist corner accent */}
            <div
              className={`absolute -bottom-1 -right-1 w-2.5 h-2.5 border-2 border-black transition-all duration-75 ${
                theme === "dark"
                  ? "bg-white border-white"
                  : "bg-[var(--brutalist-accent)] border-black"
              }`}
            />
          </button>

          <Dropdown
            trigger={
              <button
                type="button"
                className="flex items-center gap-2 px-3 h-12 border-2 border-black bg-white hover:bg-black hover:text-white text-black text-xs font-bold uppercase tracking-wide shadow-[2px_2px_0_black] transition-all duration-75 hover:shadow-none active:translate-y-[2px]"
              >
                <ArrowUpDownIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sort</span>
              </button>
            }
          >
            {SORT_OPTIONS.map((opt) => (
              <DropdownItem
                key={opt.value}
                onClick={() => setSortBy(opt.value)}
              >
                <span
                  className={
                    sortBy === opt.value
                      ? "font-bold text-[var(--brutalist-accent)]"
                      : ""
                  }
                >
                  {opt.label}
                </span>
              </DropdownItem>
            ))}
          </Dropdown>

          {/* User Avatar Menu */}
          <Dropdown
            trigger={
              <button
                type="button"
                className="flex items-center gap-2 px-4 h-12 border-2 border-black bg-[var(--brutalist-accent)] text-white font-bold uppercase tracking-wide shadow-[2px_2px_0_black] transition-all duration-75 hover:shadow-none active:translate-y-[2px] hover:bg-green-600"
              >
                <UserIcon className="w-4 h-4" />
                <span>
                  {user?.name
                    ? user.name.split(" ")[0].charAt(0).toUpperCase() +
                      user.name.split(" ")[0].slice(1)
                    : ""}
                </span>
              </button>
            }
          >
            <div className="p-2 border-b-2 max-w-[280px]">
              <p className="text-sm font-bold uppercase tracking-wide">
                {user?.name}
              </p>
              <p className="text-xs truncate">{user?.email}</p>
            </div>

            <DropdownItem icon={LogOutIcon} danger onClick={logout}>
              Log Out
            </DropdownItem>
          </Dropdown>
        </div>
      </header>

      {/* AI Chat Modal */}
      {isChatOpen && (
        <div className="relative z-50">
          <ChatInterface />
          <button
            onClick={() => setIsChatOpen(false)}
            className="fixed top-6 right-6 z-50 p-2 bg-white border-4 border-black hover:bg-black hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
};

export default Header;
