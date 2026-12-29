import React, { useEffect, useState } from 'react'
import { useDrive } from '../../hooks/useDrive'
import { Modal } from '../ui/Modal'
import { HardDriveIcon, LucideFolder } from 'lucide-react'
import { Button } from '../ui/Button'
import api from '../../config/api'

const MoveModal = ({item, isOpen, onClose}) => {
    const [availableFolders, setAvailableFolders] = useState([])
    const [selectedFolderId, setSelectedFolderId] = useState(null)
    const [isMoving, setIsMoving] = useState(false)
    const {moveItem} = useDrive()

    useEffect(()=>{
        if (!isOpen) return;
        // Fetch all top-level folders user owns
        api.get("/api/folders").then(({data})=>{
            // Exclude self if item is a folder
            const filtered = data.folders.filter((f)=>item?.item_type !== "folder" || f.id !== item.id)
            setAvailableFolders(filtered)
        })

    },[item, isOpen])

    const handleMove = async () => {
        if (!item) return;

        setIsMoving(true)
        await moveItem(item, selectedFolderId)
        setIsMoving(false)
        onClose()
    }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Move "${item.name}"`}>
         <div className="space-y-6">
             <p className="text-xs font-bold uppercase tracking-wide">Select destination folder:</p>

             <div className='bg-gray-50 border-2 border-black max-h-60 overflow-y-auto divide-y divide-black p-1'>
                <button onClick={()=> setSelectedFolderId(null)} type="button"
                className={`w-full flex items-center gap-3 px-3 py-3 text-sm font-bold uppercase tracking-wide transition border-2 border-transparent ${
                    selectedFolderId === null
                    ? "bg-[var(--brutalist-accent)] text-black border-orange-600"
                    : "text-black hover:bg-black hover:text-white"
                }`}>
                    <HardDriveIcon className="size-4"/>
                    <span>My Drive (Root)</span>
                </button>

                {/* Subfolders List */}
                {availableFolders.map((folder)=>(
                    <button onClick={()=> setSelectedFolderId(folder.id)} type="button"
                        className={`w-full flex items-center gap-3 px-3 py-3 text-sm font-bold uppercase tracking-wide transition border-2 border-transparent ${
                            selectedFolderId === folder.id
                            ? "bg-[var(--brutalist-accent)] text-black border-orange-600"
                            : "text-black hover:bg-black hover:text-white"
                        }`}>
                            <LucideFolder className="size-4 fill-[var(--brutalist-accent)]"/>
                            <span className="truncate">{folder.name}</span>
                        </button>

                ))}
             </div>

             <div className="flex items-center justify-end gap-3 pt-4 border-t-4 border-black">
                <Button variant='ghost' onClick={onClose} type="button">
                    Cancel
                </Button>
                <Button variant='primary' isLoading={isMoving} onClick={handleMove}>
                    Move Here
                </Button>
             </div>
        </div>
    </Modal>
  )
}

export default MoveModal
