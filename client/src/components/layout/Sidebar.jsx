import React, { useRef } from 'react'
import { useApp } from '../../context/AppContext'
import { Link, useLocation } from 'react-router-dom'
import { FolderPlusIcon, HardDriveIcon, HardDriveUploadIcon, PlusIcon, Trash2Icon, UsersIcon } from 'lucide-react'
import { Dropdown, DropdownItem } from '../ui/Dropdown'
import { ProgressBar } from '../ui/ProgressBar'
import { formatBytes } from '../../assets/assets'
import { useDrive } from '../../hooks/useDrive'

const Sidebar = ({onCreateFolderClick, isMobileOpen, setIsMobileOpen}) => {

    const {isUploading, uploadFiles} = useDrive()
    const {user, currentFolderId, theme, t} = useApp()
    const location = useLocation()
    const fileInputRef = useRef(null)

    const storage_used = Number(user?.storage_used ?? 0);
    const storage_limit = Number(user?.storage_limit ?? 1073741824); // 1GB
    const used_percentage = Math.min(100, Math.round((storage_used / storage_limit) * 100))

    const handleFileSelect = (e)=>{
         if (e.target.files && e.target.files.length > 0){
            uploadFiles(e.target.files, currentFolderId);
            e.target.value = "";
         }
    }

    const navItems = [
        {label: t("myDrive"), path: "/", icon: HardDriveIcon},
        {label: t("sharedFiles"), path: "/shared", icon: UsersIcon},
        {label: t("trash"), path: "/trash", icon: Trash2Icon},
    ]
  return (
    <>
        {/* Mobile overlay backdrop */}
        {isMobileOpen && (
            <div className={`fixed inset-0 z-40 md:hidden transition-colors duration-300 ${
                theme === "dark" ? "bg-black/95" : "bg-black/90"
            }`} onClick={()=> setIsMobileOpen(false)}/>
        )}

        <aside className={`fixed top-0 left-0 bottom-0 z-40 w-[256px] bg-white border-r-4 border-black flex flex-col transition-transform duration-300 md:translate-x-0 ${isMobileOpen ? "translate-x-0" : "-translate-x-full"} ${theme === "dark" ? "dark" : ""}`}>

        {/* Brand Logo Header */}
        <div className={`flex items-center gap-3 px-6 py-6 border-b-2 transition-colors duration-300 ${
            theme === "dark" ? "border-white bg-gray-900" : "border-black bg-white"
        }`}>
            <img src="/logo.svg" alt="Logo" className='size-[44px]'/>
            <div>
                <h1 className={`text-2xl font-bold uppercase tracking-wide transition-colors duration-300 ${
                    theme === "dark" ? "text-white" : "text-black"
                }`}>Storvique</h1>
                <p className={`text-xs uppercase tracking-widest mt-1 transition-colors duration-300 ${
                    theme === "dark" ? "text-gray-400" : "text-gray-600"
                }`}>Beyond Storage</p>
            </div>
        </div>

        {/* Upload CTA Dropdown */}
        <div className="p-4">
            <input type="file" ref={fileInputRef} multiple className='hidden' onChange={handleFileSelect} />

            <Dropdown
            trigger={
                <button type="button" disabled={isUploading} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[var(--brutalist-accent)] hover:bg-[#166534] text-white font-bold uppercase tracking-wide transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                    <PlusIcon className='size-5'/>
                    <span>New Item</span>
                </button>
            }
            align='left'
            className='w-32'>
                <DropdownItem icon={HardDriveUploadIcon} onClick={()=> fileInputRef.current?.click()}>
                    Upload Files
                </DropdownItem>
                <DropdownItem icon={FolderPlusIcon} onClick={onCreateFolderClick}>
                    New Folder
                </DropdownItem>
            </Dropdown>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            {navItems.map((item)=>{
                 const Icon = item.icon;
                 const isActive = item.path === "/" ? location.pathname === "/" || location.pathname.startsWith("/drive") : location.pathname === item.path;

                 return (
                    <Link key={item.path} to={item.path} onClick={()=> setIsMobileOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-bold uppercase tracking-wide transition-colors p-2 border-r-4 ${
                        isActive
                        ? "border-[var(--brutalist-accent)] bg-green-100 text-[var(--brutalist-accent)]"
                        : theme === "dark"
                          ? "text-gray-300 hover:bg-gray-800 hover:text-white"
                          : "text-black hover:bg-black hover:text-white"
                    }`}>
                        <Icon className={`size-4 transition-colors duration-300 ${
                            isActive ? "text-[var(--brutalist-accent)]" :
                            theme === "dark" ? "text-gray-300" : "text-black"
                        }`}/>
                        <span className={`transition-colors duration-300 ${
                            theme === "dark" && !isActive ? "text-gray-300" : ""
                        }`}>{item.label}</span>
                    </Link>
                 )
            })}
        </nav>

        {/* Storage Usage Widget */}
        <div className={`p-4 border-t-2 transition-colors duration-300 ${
            theme === "dark" ? "border-white bg-gray-900" : "border-black bg-gray-50"
        }`}>
            <div className='flex items-center justify-between text-xs font-bold uppercase tracking-wide mb-4'>
                <span className={`transition-colors duration-300 ${theme === "dark" ? "text-white" : "text-black"}`}>Storage</span>
                <span className={`transition-colors duration-300 ${theme === "dark" ? "text-gray-300" : "text-black"}`}>{used_percentage}%</span>
            </div>
            <div className={`border-2 p-2 mb-3 transition-colors duration-300 ${
                theme === "dark" ? "border-white bg-gray-800" : "border-black bg-white"
            }`}>
                <ProgressBar progress={used_percentage} color={used_percentage > 90 ? "bg-red-600" : used_percentage > 75 ? "bg-amber-500" : "bg-[var(--brutalist-accent)]"}/>
            </div>

                <p className={`text-[11px] font-bold uppercase tracking-wide transition-colors duration-300 ${
                    theme === "dark" ? "text-gray-400" : "text-gray-600"
                }`}>
                    {formatBytes(storage_used)} of {formatBytes(storage_limit)} used
                </p>
        </div>

        </aside>
    </>
  )
}

export default Sidebar
