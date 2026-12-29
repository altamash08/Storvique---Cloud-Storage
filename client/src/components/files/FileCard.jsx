import React from 'react'
import { formatBytes, getFileIcon } from '../../assets/assets'
import { ItemDropdown } from '../ui/ItemDropdown'
import {format} from 'date-fns'

const FileCard = ({ file, onPreview, onShare, onRename, onMove, onDelete}) => {
  return (
    <div className='group relative bg-white border-2 border-black p-4 hover:border-orange-600 transition-all cursor-pointer flex flex-col justify-between'>

        <div className='flex items-start justify-between gap-3 mb-4'>
            <div className="p-3 border-2 border-black bg-white">
                {getFileIcon(file.mime_type, "size-7")}
            </div>
            <ItemDropdown item={file} onPreview={onPreview} onShare={onShare} onRename={onRename} onMove={onMove} onDelete={onDelete}/>
        </div>

        <div>
            <h4 className='text-sm font-bold uppercase tracking-wide bg-[var(--brutalist-accent)] inline-block px-2 py-0.5 mb-3 border-2 border-transparent'>
                <div className="truncate" title={file.name}>
                    {file.name}
                </div>
            </h4>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide border-t-2 border-gray-200 pt-2 mt-2">
                <span>{formatBytes(file.size)}</span>
                <span>{format(new Date(file.created_at), "MMM d, yyyy")}</span>
            </div>
        </div>

    </div>
  )
}

export default FileCard
