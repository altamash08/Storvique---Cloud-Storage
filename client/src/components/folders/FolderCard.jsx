import { LucideFolder } from 'lucide-react'
import React from 'react'
import { ItemDropdown } from '../ui/ItemDropdown'

const FolderCard = ({folder, onClick, onShare, onRename, onMove, onDelete}) => {
  return (
    <div
     className="group relative bg-white border-2 border-black p-4 hover:border-orange-600 transition-all cursor-pointer flex items-center justify-between">
       <button
        type="button"
         onClick={() => onClick(folder)}
        className="flex-1 flex items-center gap-4 pr-4 text-left min-w-0 border-r-2 border-transparent hover:border-orange-600 p-2 transition-colors">
            <div className="p-3 border-2 border-black bg-white">
                <LucideFolder className="size-7"/>
            </div>
            <h4 className="text-sm font-bold uppercase tracking-wide truncate">
                <div title={folder.name}>{folder.name}</div>
            </h4>
        </button>

        <ItemDropdown item={folder} onShare={onShare} onRename={onRename} onMove={onMove} onDelete={onDelete}/>
    </div>
  )
}

export default FolderCard
