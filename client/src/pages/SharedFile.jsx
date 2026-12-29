import { CheckIcon, CopyIcon, ExternalLinkIcon, Trash2Icon, UsersIcon } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { EmptyState } from '../components/ui/EmptyState'
import { Spinner } from '../components/ui/Spinner'
import { copyShareLink, getFileIcon } from '../assets/assets'
import { format } from 'date-fns'
import api from '../config/api'
import toast from 'react-hot-toast'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'

const SharedFile = () => {

  const [shares, setShares] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [deletingShare, setDeletingShare] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [copiedToken, setCopiedToken] = useState(null)

   const fetchShares = async (params) => {
     setIsLoading(true);
     try {
      const { data } = await api.get("/api/shares")
      setShares(data.share_links || [])
     } catch {
       toast.error("Error loading shared links.");
     }finally{
      setIsLoading(false)
     }
   }

   useEffect(()=>{
    fetchShares()
   },[])

   const handleCopy = (token)=>{
      copyShareLink(token)
      setCopiedToken(token)
      setTimeout(()=> setCopiedToken(null), 2000)
   }

    const handleDeleteShare = async () => {
      if(!deletingShare) return;

      setIsDeleting(true)
      try {
        await api.delete(`/api/shares/${deletingShare.id}`)
         toast.success("Share link deleted.");
         setShares((prev)=> prev.filter((s)=>s.id !== deletingShare.id))
      } catch (err) {
        toast.error(err.response?.data?.error || "Error deleting share link.");
      } finally{
        setIsDeleting(false)
        setDeletingShare(null)
      }
    }

  return (
    <div className="space-y-8">
      {/* page title & desc */}
       <div className="flex items-center justify-between border-b-4 border-black pb-6">
          <div className="flex items-center gap-4">
            <div className="bg-black text-white p-2.5 border-2 border-black">
              <UsersIcon className="size-5" />
            </div>
            <div>
              <h2 className="text-2xl font-bold uppercase tracking-widest">Shared Links</h2>
              <p className="text-sm font-bold uppercase tracking-wide text-gray-600">Share links you have created</p>
            </div>
        </div>
      </div>

      {/* page content */}
      {isLoading ? (
        <div className='py-20 flex justify-center border-2 border-black p-8 bg-white'>
          <Spinner size="lg" className="text-[var(--brutalist-accent)]"/>
        </div>
      ) : shares.length === 0 ? (
        <EmptyState title='No shared links yet' description='Links you generate for sharing files and folders will appear here.' icon={UsersIcon}/>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shares.map((share)=>(
            <div key={share.id} className='bg-white border-2 border-black p-6 space-y-4 flex flex-col justify-between hover:border-orange-600 transition-colors'>
                <div>
                    <div className='flex items-center gap-3 mb-4 border-b-2 border-black pb-3'>
                        <div className="bg-gray-100 border-2 border-black p-3">
                            {getFileIcon(share.mime_type, "size-7")}
                        </div>
                        <div>
                            <h4 className='text-sm font-bold uppercase tracking-wide truncate'>{share.name}</h4>
                            <p className='text-xs font-bold uppercase tracking-wide text-gray-600 mt-1'>
                                {format(new Date(share.created_at), "MMM d, yyyy")}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-3 pt-4 border-t-4 border-black">
                    <p className="text-xs font-bold uppercase tracking-wide">Share Link</p>
                    <div className="flex items-center gap-2">
                        <div className="flex-1 border-2 border-black bg-white px-4 py-3">
                            <p className="text-xs font-mono break-all">{share.share_link}</p>
                        </div>
                        <button onClick={() => handleCopy(share.token)} className="p-3 border-2 border-black bg-white hover:bg-[var(--brutalist-accent)] hover:text-black font-bold uppercase tracking-wide transition-colors" title="Copy">
                            {copiedToken === share.token ? <CheckIcon className="size-4"/> : <CopyIcon className="size-4"/>}
                        </button>
                    </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t-4 border-black">
                    <a href={share.share_link} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-black font-bold uppercase tracking-wide text-xs border-2 border-black transition">
                        <ExternalLinkIcon className="size-3"/> Open
                    </a>
                    <button onClick={() => setDeletingShare(share)} className="p-2 border-2 border-black bg-black hover:bg-red-600 text-white font-bold uppercase tracking-wide text-xs transition-colors" title="Delete">
                        <Trash2Icon className="size-4"/>
                    </button>
                </div>

            </div>
          ))}
        </div>
      )}

      <ConfirmDialog isOpen={!!deletingShare} onClose={()=> setDeletingShare(null)} onConfirm={handleDeleteShare} title='Delete this link?' message='This action will permanently remove this share link. This action cannot be undone.' confirmText="Delete" isLoading={isDeleting}/>

    </div>
  )
}

export default SharedFile
