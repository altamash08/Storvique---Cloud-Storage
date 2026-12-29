import { LucideFolder, RotateCcwIcon, Trash2Icon, TrashIcon } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { useDrive } from '../hooks/useDrive'
import { useApp } from '../context/AppContext'
import api from '../config/api'
import toast from 'react-hot-toast'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Spinner } from '../components/ui/Spinner'
import { formatBytes, getFileIcon } from '../assets/assets'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'

function TrashItemCard({item, isFolder, onRestore, onDelete }){
  return (
    <div className="bg-white border-2 border-black p-4 flex items-center justify-between hover:border-orange-600 transition-colors">
      <div className="flex items-center gap-3 min-w-0 pr-2">
        {isFolder ? <LucideFolder className="size-6 text-[var(--brutalist-accent)] shrink-0"/> : getFileIcon(item.mime_type)}
        <div className="min-w-0">
          <p className='text-sm font-bold uppercase tracking-wide truncate border-t-2 border-gray-200 pt-2'>{item.name}</p>
          {!isFolder && <p className='text-[11px] font-bold uppercase tracking-wide text-gray-600 mt-1'>{formatBytes(item.size)}</p>}
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button className="p-2 border-2 border-black bg-white hover:bg-[var(--brutalist-accent)] hover:text-black font-bold uppercase tracking-wide text-xs transition-colors" title="Restore" onClick={()=> onRestore(item)}>
          <RotateCcwIcon className="size-4"/>
        </button>

        <button className="p-2 border-2 border-black bg-black hover:bg-red-600 text-white font-bold uppercase tracking-wide text-xs transition-colors" title="Delete permanently" onClick={()=> onDelete(item)}>
          <TrashIcon className="size-4"/>
        </button>
      </div>
    </div>
  )
}

const Trash = () => {

  const [{files, folders}, setTrash] = useState({files: [], folders: []})
  const [isLoading, setIsLoading] = useState(true)
  const [isEmptying, setIsEmptying] = useState(false)
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false)

  const {restoreItem, permanentDeleteItem} = useDrive()
  const { refreshUser } = useApp()

  const fetchTrash = async (params) => {
    setIsLoading(true);
    try {
       const { data } = await api.get("/api/trash")
       setTrash({files: data.files || [], folders: data.folders|| [] })
    } catch {
      toast.error("Error loading trash");
    }finally{
      setIsLoading(false);
    }
  }

  useEffect(()=>{
    fetchTrash()
  },[])

  const handleAction = async (actionFn, item, isFolder) => {
    const ok = await actionFn({ id: item.id, item_type: isFolder ? "folder" : "file"})
    if(ok){
      setTrash((prev)=>(
        {
          files: isFolder ? prev.files : prev.files.filter((f)=> f.id !== item.id),
          folders: isFolder ? prev.folders.filter((f) => f.id !== item.id) : prev.folders
        }
      ))
    }
  }

  const handleEmptyTrash = async () => {
    setIsEmptying(true)
    try {
      await api.post("/api/trash/empty")
      toast.success("Trash emptied.");
      setTrash({files: [], folders: []})
      await refreshUser()
    } catch {
       toast.error("Error emptying trash.");
    }finally{
      setIsEmptying(false);
       setShowEmptyConfirm(false);
    }
  }

  const hasItems = files.length > 0 || folders.length >0;

  return (
    <div className="space-y-8">
      <div className='flex items-center justify-between border-b-4 border-black pb-6'>
         <div className="flex items-center gap-4">
            <div className="bg-black text-white p-2.5 border-2 border-black">
              <Trash2Icon className="size-5" />
            </div>
            <div>
              <h2 className="text-2xl font-bold uppercase tracking-widest">Trash</h2>
              <p className="text-sm font-bold uppercase tracking-wide text-gray-600">Items in trash are soft deleted</p>
            </div>
        </div>
        {hasItems &&
          <Button variant="danger" size="sm" onClick={()=> setShowEmptyConfirm(true)}>
            Empty Trash
          </Button>

        }
      </div>

      {isLoading ? (
        <div className='pb-20 flex justify-center border-2 border-black p-8 bg-white'>
           <Spinner size="lg" className="text-[var(--brutalist-accent)]" />
        </div>
      ) : !hasItems ? (
        <EmptyState title='Trash is empty'
        description='Items you delete will show up here before being permanently removed.'
        icon={Trash2Icon} />
      ) : (
        <div className="space-y-8">
          {[
            { title: "Folders", items: folders, isFolder: true },
            { title: "Files", items: files, isFolder: false },
          ].filter(({ items })=> items.length > 0)
          .map(({ title, items, isFolder })=>(
            <div key={title}>
              <h3 className="text-xs font-bold uppercase tracking-widest mb-4 border-l-4 border-black pl-3">{title}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {items.map((item)=>(
                  <TrashItemCard key={item.id}
                  item={item}
                  isFolder={isFolder}
                  onRestore={(it)=> handleAction(restoreItem, it, isFolder)}
                  onDelete={(it)=> handleAction(permanentDeleteItem, it, isFolder)}/>
                ))}
              </div>
            </div>
          ))

          }

          <ConfirmDialog isOpen={showEmptyConfirm} onClose={()=> setShowEmptyConfirm(false)} onConfirm={handleEmptyTrash} title='Empty Trash?' message='All items in trash will be permanently deleted. This action cannot be undone.' confirmText="Empty Trash" isLoading={isEmptying}/>
        </div>
      )}

    </div>
  )
}

export default Trash
