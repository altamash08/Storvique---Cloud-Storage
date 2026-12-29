import React, { useCallback, useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { CheckIcon, CopyIcon, Loader2Icon, XIcon } from 'lucide-react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import api from '../../config/api'
import toast from 'react-hot-toast'

const ShareModal = ({item, isOpen, onClose}) => {
    const [copied, setCopied] = useState(false)
    const [generatedLink, setGeneratedLink] = useState("")
    const [shareLinkId, setShareLinkId] = useState(null)
    const [isLoading, setIsLoading] = useState(false)

    const getOrCreateShareLink = useCallback(async () => {
        if(!item) return;

        setIsLoading(true)
        try {
            const { data } = await api.post("/api/shares", {
                resource_type: item.item_type === "folder" ? "folder" : "file",
                resource_id: item.id,
                permission: "download",
            })

            const link = data.share_link;
            if(link?.token){
                const fullUrl = `${window.location.origin}/s/${link.token}`;
                setGeneratedLink(fullUrl)
                setShareLinkId(link.id)
            }
        } catch (err) {
            toast.error(err.response?.data?.error || "Error generating share link.");
        }finally{
            setIsLoading(false)
        }
    },[item])

    useEffect(()=>{
        if (isOpen && item) {
            setCopied(false)
            setGeneratedLink("")
            setShareLinkId(null)
            getOrCreateShareLink()
        }
    },[isOpen, item, getOrCreateShareLink])

    const copyToClipboard = async ()=>{
        if(!generatedLink) return;

        try {
            await navigator.clipboard.writeText(generatedLink)
            setCopied(true)
            toast.success("Link copied to clipboard!")
            setTimeout(()=> setCopied(false), 2000)
        } catch {
            toast.error("Could not copy the link. Copy it manually.")
        }
    }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Share ${item?.item_type === "folder" ? "Folder" : "File"}`}>
        <div className="space-y-6">
            <div className="bg-gray-50 border-2 border-black p-4">
                <p className="text-sm font-bold uppercase tracking-wide mb-3">Share Link</p>
                <div className="flex items-center gap-3">
                    <div className="flex-1 border-2 border-black bg-white px-4 py-3">
                        <p className="text-xs font-mono break-all">{generatedLink || (isLoading ? <Loader2Icon className="inline animate-spin size-4"/> : "Generating...")}</p>
                    </div>
                    <Button variant="secondary" onClick={copyToClipboard} disabled={!generatedLink || copied}>
                        {copied ? <CheckIcon className="size-4"/> : <CopyIcon className="size-4"/>}
                        {copied ? "Copied!" : "Copy"}
                    </Button>
                </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t-4 border-black">
                <Button variant='ghost' onClick={onClose} type="button">
                    Close
                </Button>
            </div>
        </div>

    </Modal>
  )
}

export default ShareModal
