import React from 'react'
import { useApp } from '../../context/AppContext'
import { Spinner } from '../ui/Spinner'
import { EmptyState } from '../ui/EmptyState'
import FolderCard from '../folders/FolderCard'
import FileCard from './FileCard'

const FileGrid = ({onFolderClick, onPreviewFile, onShareItem, onRenameItem, onMoveItem, onDeleteItem}) => {

    const {folders, files, isDriveLoading} = useApp()

    if(isDriveLoading){
        return (
            <div className="py-20 flex flex-col items-center justify-center gap-4 border-2 border-black p-8 bg-white">
                <Spinner size="lg" className="text-[var(--brutalist-accent)]"/>
                <p className="text-sm font-bold uppercase tracking-wide">Loading items...</p>
            </div>
        )
    }

    const hasFolders = folders && folders.length > 0;
    const hasFiles = files && files.length > 0;

    if(!hasFolders && !hasFiles){
        return <EmptyState />
    }

  return (
    <div className="space-y-8">
         {/* Folders Section */}
         {hasFolders && (
            <div>
                <h3 className="text-xs font-bold uppercase tracking-widest mb-4 border-l-4 border-black pl-3">Folders</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {folders.map((folder)=>(
                        <FolderCard
                        key={folder.id}
                        folder={folder}
                        onClick={onFolderClick}
                        onShare={(item)=> onShareItem({...item, item_type: "folder"})}
                        onRename={(item)=> onRenameItem({...item, item_type: "folder"})}
                        onMove={(item) => onMoveItem({ ...item, item_type: "folder" })}
                        onDelete={(item) => onDeleteItem({ ...item, item_type: "folder" })}/>
                    ))}
                </div>
            </div>
         )}

         {/* Files Section */}
         {hasFiles && (
            <div>
                <h3 className="text-xs font-bold uppercase tracking-widest mb-4 border-l-4 border-black pl-3">Files</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {files.map((file)=>(
                        <FileCard key={file.id}
                        file={file}
                        onPreview={onPreviewFile}
                         onShare={(item)=> onShareItem({...item, item_type: "file"})}
                        onRename={(item)=> onRenameItem({...item, item_type: "file"})}
                        onMove={(item) => onMoveItem({ ...item, item_type: "file" })}
                        onDelete={(item) => onDeleteItem({ ...item, item_type: "file" })}/>
                    ))}
                </div>
            </div>
         )}
    </div>
  )
}

export default FileGrid