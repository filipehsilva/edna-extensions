"use client";

import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, MessageSquare, Clock, Zap } from "lucide-react";

export default function PlacementPage() {
  useEffect(() => {
    // Load Bitrix24 form script
    const script = document.createElement('script');
    script.setAttribute('data-b24-form', 'inline/245/w3aofc');
    script.setAttribute('data-skip-moving', 'true');
    script.src = `https://cdn.bitrix24.com.br/b18257535/crm/form/loader_245.js?${Date.now() / 180000 | 0}`;
    script.async = true;
    
    const container = document.getElementById('bitrix-form-container');
    if (container) {
      container.appendChild(script);
    }

    return () => {
      // Cleanup script on unmount
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Edna WhatsApp Integration
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Extend your Bitrix24 workflow automation with powerful WhatsApp messaging capabilities through Edna
          </p>
        </div>

        {/* Overview Card */}
        <Card className="mb-12 border-2">
          <CardHeader>
            <CardTitle className="text-2xl">What is this application?</CardTitle>
            <CardDescription className="text-base">
              A powerful extension for Bitrix24 workflow automation
            </CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-4">
            <p>
              This application extends the standard Bitrix24 native integration by enabling automation nodes in the Bitrix24 Workflow Designer specifically for Edna. 
              It seamlessly integrates with your existing workflows, allowing you to create sophisticated WhatsApp communication automation.
            </p>
            <p>
              By using this extension, you can send template messages and verify if there are open chat windows with your customers, 
              helping you save costs on template message automation and improve customer engagement.
            </p>
          </CardContent>
        </Card>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <MessageSquare className="size-6 text-blue-600" />
                </div>
                <CardTitle>Template Messages</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-5 text-green-600 mt-0.5 shrink-0" />
                  <span>Send text messages with buttons and formatting</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-5 text-green-600 mt-0.5 shrink-0" />
                  <span>Send images with captions</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-5 text-green-600 mt-0.5 shrink-0" />
                  <span>Send PDF documents</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-5 text-green-600 mt-0.5 shrink-0" />
                  <span>Send video messages</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                  <Clock className="size-6 text-purple-600" />
                </div>
                <CardTitle>Chat Window Verification</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-5 text-green-600 mt-0.5 shrink-0" />
                  <span>Check if customer has sent messages in the last 24 hours</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-5 text-green-600 mt-0.5 shrink-0" />
                  <span>Save costs on template messages</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="size-5 text-green-600 mt-0.5 shrink-0" />
                  <span>Make smart automation decisions</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Benefits Card */}
        <Card className="mb-12 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-900 border-2">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <Zap className="size-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl">Key Benefits</CardTitle>
                <CardDescription>Why use this integration?</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <h3 className="font-semibold mb-2">💰 Cost Savings</h3>
                <p className="text-sm text-muted-foreground">
                  Verify chat windows before sending template messages to reduce unnecessary costs
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">⚡ Seamless Integration</h3>
                <p className="text-sm text-muted-foreground">
                  Works directly in your Bitrix24 Workflow Designer without external tools
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">🔄 Automated Workflows</h3>
                <p className="text-sm text-muted-foreground">
                  Create sophisticated WhatsApp automation with drag-and-drop simplicity
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Form Section */}
        <Card className="mb-12">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Have Questions?</CardTitle>
          </CardHeader>
          <CardContent>
            <div id="bitrix-form-container" className="min-h-[400px]">
              {/* Bitrix24 form will be injected here */}
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center py-8 border-t">
          <p className="text-muted-foreground mb-2">
            Developed with ❤️ and care by the team at
          </p>
          <a 
            href="https://arrecifedigital.com.br/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-700 font-semibold text-lg hover:underline"
          >
            Arrecife Digital
          </a>
        </div>
      </div>
    </div>
  );
}