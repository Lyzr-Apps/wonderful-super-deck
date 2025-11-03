'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { FileText, Upload, Send, Menu, X, Trash2, Plus, ChevronDown, ChevronUp, Search } from 'lucide-react'

interface Document {
  id: string
  name: string
  size: number
  uploadDate: string
  status: 'processing' | 'ready'
}

interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: string
  sources?: Array<{
    document_name: string
    pages: number[]
    excerpt: string
    relevance_score: number
  }>
  sourceCount?: number
  confidence?: number
  followUpSuggestions?: string[]
}

const AGENT_ID = '6908eaac4d0da282a1341407'

const SAMPLE_DOCUMENTS: Document[] = [
  {
    id: '1',
    name: 'Research Paper on AI.pdf',
    size: 2400,
    uploadDate: '2024-01-15',
    status: 'ready',
  },
  {
    id: '2',
    name: 'Product Manual.pdf',
    size: 1800,
    uploadDate: '2024-01-14',
    status: 'ready',
  },
  {
    id: '3',
    name: 'Meeting Notes.pdf',
    size: 950,
    uploadDate: '2024-01-13',
    status: 'ready',
  },
  {
    id: '4',
    name: 'Technical Specifications.pdf',
    size: 3200,
    uploadDate: '2024-01-12',
    status: 'ready',
  },
]

export default function HomePage() {
  const [documents, setDocuments] = useState<Document[]>(SAMPLE_DOCUMENTS)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'agent',
      content: 'Welcome to Knowledge Search Agent. Upload documents to start searching, or explore the sample documents already available. Ask me anything about your documents!',
      timestamp: new Date().toISOString(),
    },
  ])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [selectedSources, setSelectedSources] = useState<string | null>(null)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim() || loading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: query,
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMessage])
    setQuery('')
    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          agent_id: AGENT_ID,
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const agentResponse = data.response
        const agentMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'agent',
          content: agentResponse.answer || agentResponse.result?.answer || JSON.stringify(agentResponse),
          timestamp: new Date().toISOString(),
          sources: agentResponse.sources || agentResponse.result?.sources || [],
          sourceCount: agentResponse.source_count || agentResponse.result?.source_count || 0,
          confidence: agentResponse.confidence || agentResponse.result?.confidence || 0,
          followUpSuggestions: agentResponse.follow_up_suggestions || agentResponse.result?.follow_up_suggestions || [],
        }
        setMessages((prev) => [...prev, agentMessage])
      } else {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'agent',
          content: 'I encountered an error processing your query. Please try again.',
          timestamp: new Date().toISOString(),
        }
        setMessages((prev) => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: 'An error occurred while searching. Please try again.',
        timestamp: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  function handleNewSearch() {
    setMessages([
      {
        id: '1',
        type: 'agent',
        content: 'Welcome to Knowledge Search Agent. Upload documents to start searching, or explore the sample documents already available. Ask me anything about your documents!',
        timestamp: new Date().toISOString(),
      },
    ])
  }

  function handleDeleteDocument(id: string) {
    setDocuments((prev) => prev.filter((doc) => doc.id !== id))
  }

  function handleUploadFiles(files: FileList | null) {
    if (!files) return

    const newDocs: Document[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (file.type === 'application/pdf') {
        newDocs.push({
          id: Date.now().toString() + i,
          name: file.name,
          size: file.size,
          uploadDate: new Date().toISOString().split('T')[0],
          status: 'processing',
        })
      }
    }

    setDocuments((prev) => [...prev, ...newDocs])

    setTimeout(() => {
      setDocuments((prev) =>
        prev.map((doc) =>
          newDocs.find((d) => d.id === doc.id) ? { ...doc, status: 'ready' } : doc
        )
      )
    }, 2000)

    setUploadDialogOpen(false)
  }

  const formatFileSize = (bytes: number) => {
    return (bytes / 1024).toFixed(1) + ' KB'
  }

  return (
    <div className="flex h-screen bg-white text-gray-900">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-80' : 'w-0'
        } bg-gray-50 border-r border-gray-200 transition-all duration-300 overflow-hidden flex flex-col`}
      >
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900">Knowledge Base</h1>
            <button onClick={() => setSidebarOpen(false)} className="p-1 hover:bg-gray-200 rounded">
              <X size={20} className="text-gray-600" />
            </button>
          </div>
          <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                <Upload size={18} className="mr-2" />
                Upload Documents
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Upload PDF Documents</DialogTitle>
              <DialogDescription>
                Upload one or more PDF files to add them to your knowledge base.
              </DialogDescription>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 hover:bg-blue-50 transition-colors cursor-pointer"
                onClick={() => document.getElementById('file-input')?.click()}
              >
                <Upload size={32} className="mx-auto mb-2 text-gray-400" />
                <p className="text-gray-700 font-medium">Drag & drop PDFs here or click to browse</p>
                <p className="text-sm text-gray-500 mt-1">Only PDF files are supported</p>
                <input
                  id="file-input"
                  type="file"
                  multiple
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => handleUploadFiles(e.target.files)}
                />
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <ScrollArea className="flex-1 p-6">
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="p-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 group transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-2 flex-1">
                    <FileText size={18} className="text-gray-400 mt-1 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{doc.name}</p>
                      <p className="text-xs text-gray-500 mt-1">{formatFileSize(doc.size)}</p>
                      <p className="text-xs text-gray-400">{doc.uploadDate}</p>
                      <div className="mt-2">
                        {doc.status === 'processing' ? (
                          <span className="inline-flex items-center gap-1 text-xs text-blue-600">
                            <div className="w-2 h-2 bg-blue-600 rounded-full animate-spin" />
                            Processing
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-green-600">
                            <div className="w-2 h-2 bg-green-600 rounded-full" />
                            Ready
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteDocument(doc.id)}
                    className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          {documents.length === 0 && (
            <div className="text-center py-8">
              <FileText size={32} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm text-gray-500">No documents uploaded yet</p>
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between bg-white">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
            >
              <Menu size={20} />
            </button>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Knowledge Search Agent</h2>
              <p className="text-sm text-gray-500">Search your document library</p>
            </div>
          </div>
          <Button
            onClick={handleNewSearch}
            variant="outline"
            className="border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            <Plus size={18} className="mr-2" />
            New Search
          </Button>
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1 p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                onMouseEnter={() => setHoveredMessageId(message.id)}
                onMouseLeave={() => setHoveredMessageId(null)}
              >
                <div
                  className={`max-w-2xl ${
                    message.type === 'user'
                      ? 'bg-blue-600 text-white rounded-lg rounded-tr-none'
                      : 'bg-gray-50 text-gray-900 rounded-lg rounded-tl-none border border-gray-200'
                  } p-4`}
                >
                  <p className="text-sm leading-relaxed">{message.content}</p>

                  {message.type === 'agent' && message.sources && message.sources.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <Collapsible>
                        <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700">
                          <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-semibold">
                            {message.sourceCount} {message.sourceCount === 1 ? 'Source' : 'Sources'}
                          </span>
                          <ChevronDown size={16} />
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-3 space-y-3">
                          {message.sources.map((source, idx) => (
                            <div key={idx} className="p-3 bg-white rounded border border-gray-200">
                              <p className="text-sm font-medium text-gray-900">{source.document_name}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                Pages: {source.pages.join(', ')} | Relevance: {(source.relevance_score * 100).toFixed(0)}%
                              </p>
                              <p className="text-sm text-gray-600 italic mt-2">"{source.excerpt}"</p>
                            </div>
                          ))}
                        </CollapsibleContent>
                      </Collapsible>
                    </div>
                  )}

                  {message.type === 'agent' && message.followUpSuggestions && message.followUpSuggestions.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-medium text-gray-500 mb-2">Suggested follow-ups:</p>
                      <div className="space-y-2">
                        {message.followUpSuggestions.slice(0, 2).map((suggestion, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              setQuery(suggestion)
                              setTimeout(() => {
                                const form = document.querySelector('form') as HTMLFormElement
                                form?.dispatchEvent(new Event('submit', { bubbles: true }))
                              }, 0)
                            }}
                            className="w-full text-left text-xs p-2 rounded bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 transition-colors"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Search Input */}
        <div className="border-t border-gray-200 bg-white p-6">
          <form onSubmit={handleSearch} className="max-w-4xl mx-auto">
            <div className="relative flex gap-2">
              <div className="flex-1 relative">
                <Search size={18} className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Ask anything about your documents..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  disabled={loading}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-500"
                  autoFocus
                />
              </div>
              <Button
                type="submit"
                disabled={loading || !query.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                <Send size={18} />
              </Button>
            </div>
            {documents.length === 0 && (
              <p className="text-xs text-gray-500 mt-2">Upload documents to start searching</p>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
