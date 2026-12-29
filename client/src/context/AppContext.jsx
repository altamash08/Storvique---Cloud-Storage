import { createContext, useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../config/api";
import { translations } from "../translations/translations";

const AppContext = createContext()

const ROOT_BREADCRUMB = [{id: null, name: "My Drive"}]
const getErrMsg = (err, fallback) => err.response?.data?.error || fallback;

export const AppProvider = ({children})=>{

     const [user, setUser] = useState(null)
     const [isLoading, setIsLoading] = useState(true)

     // Upload Global State
      const [isUploading, setIsUploading] = useState(false);
      const [uploadProgress, setUploadProgress] = useState(0);

      // Drive View State
      const [currentFolderId, setCurrentFolderId] = useState(null)
      const [breadcrumbs, setBreadcrumbs] = useState(ROOT_BREADCRUMB)
      const [folders, setFolders] = useState([])
      const [files, setFiles] = useState([]);
      const [isDriveLoading, setIsDriveLoading] = useState(false)

      // Filter & Sort State
      const [searchQuery, setSearchQuery] = useState("")
      const [sortBy, setSortBy] = useState("name_asc")

      // Theme & Language State
      const [theme, setTheme] = useState(localStorage.getItem("storvique_theme") || "light")
      const [language, setLanguage] = useState(localStorage.getItem("storvique_lang") || "en")

      useEffect(() => {
          localStorage.setItem("storvique_theme", theme);
          if (theme === "dark") {
              document.documentElement.classList.add("dark");
          } else {
              document.documentElement.classList.remove("dark");
          }
      }, [theme]);

      useEffect(() => {
          localStorage.setItem("storvique_lang", language);
      }, [language]);

      const toggleTheme = () => {
          setTheme(prev => {
              const newTheme = prev === "light" ? "dark" : "light";

              // Brutalist flash effect on theme change
              const flash = document.createElement('div');
              flash.style.cssText = `
                  position: fixed;
                  inset: 0;
                  z-index: 9999;
                  pointer-events: none;
                  background: ${newTheme === "dark" ? "#000000" : "#ffffff"};
                  opacity: 0;
                  transition: opacity 0.05s linear;
              `;
              document.body.appendChild(flash);

              // Trigger flash
              requestAnimationFrame(() => {
                  flash.style.opacity = "0.3";
                  setTimeout(() => {
                      flash.style.opacity = "0";
                      setTimeout(() => flash.remove(), 50);
                  }, 50);
              });

              return newTheme;
          });
      };

      const changeLanguage = (lang) => {
          setLanguage(lang);
          const msg = translations[lang]?.langChanged || `Language changed to ${lang}`;
          toast.success(msg);
      };

      const t = (key) => {
          return translations[language]?.[key] || translations["en"]?.[key] || key;
      };

     // Refresh User Profile & Storage Stats
     const refreshUser = useCallback(async ()=>{
        try {
            const {data} = await api.get("/api/auth/me");
            setUser(data.user)
            return data.user;
        } catch (error) {
            setUser(null)
            return null
        }
     },[])

     // Check Auth Status on App Load
     useEffect(()=>{
        refreshUser().finally(()=> setIsLoading(false))
     },[refreshUser])

    // Auth Actions Helper
    const authAction = async (requestFn, successMsg, errorFallback)=>{
        try {
            const {data} = await requestFn();
            setUser(data.user)
            if(successMsg) toast.success(successMsg)
                return true;
        } catch (error) {
             toast.error(getErrMsg(error, errorFallback))
             return false
        }
    }

    const login = (email, password)=>{
        return authAction(()=> api.post("/api/auth/login", {email, password}), "Welcome back!", "Login failed")
    }

    const register = (name, email, password)=>{
        return authAction(()=> api.post("/api/auth/register", {name, email, password}), "Account created successfully!", "Registration failed")
    }

    const logout = async ()=>{
        try {
            await api.post("/api/auth/logout")
            setUser(null)
            toast.success("Logged out")
        } catch (error) {
            toast.error("Logout error");
        }
    }

     const fetchDriveContent = useCallback(
        async (folderId = currentFolderId, search = searchQuery, sort = sortBy)=>{
            if(!user) return;
            setIsDriveLoading(true)
            try {
                const parentParam = folderId || "null";
                const [folderRes, fileRes, detailRes] = await Promise.all([
                    api.get("/api/folders", {params: { parent_id: parentParam }}),
                    api.get("/api/files", {params: { folder_id: parentParam, search, sort }}),
                    folderId ? api.get(`/api/folders/${folderId}`) : null,
                ])

                setFolders(folderRes.data.folders);
                setFiles(fileRes.data.files);
                setBreadcrumbs(detailRes?.data?.breadcrumbs || ROOT_BREADCRUMB)
            } catch {
                toast.error("Error loading drive contents");
            }finally{
                setIsDriveLoading(false)
            }
        },
        [user, currentFolderId, searchQuery, sortBy]
     )

     const value = {
        user, setUser, login, register, logout,
        isLoading, isAuthenticated: !!user,
        isUploading,
        setIsUploading,
        uploadProgress,
        setUploadProgress,
        refreshUser,
        currentFolderId,
        setCurrentFolderId,
        breadcrumbs,
        folders,
        setFolders,
        files,
        setFiles,
        isDriveLoading,
        fetchDriveContent,
        searchQuery,
        setSearchQuery,
        sortBy,
        setSortBy,
        theme,
        toggleTheme,
        language,
        changeLanguage,
        t,
     }

    return <AppContext.Provider value={value}>
        {children}
    </AppContext.Provider>
}

export const useApp = ()=> useContext(AppContext);