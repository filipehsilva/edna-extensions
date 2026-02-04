"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { getB24 } from "@/lib/b24";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export default function OnAppInstall() {
  const [status, setStatus] = useState<"installing" | "success" | "error">("installing");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>("Starting installation...");

  useEffect(() => {
    async function handleInstallation() {
      try {
        const $b24 = await getB24();
        
        // Obter o domínio atual do app
        const appDomain = process.env.NEXT_PUBLIC_APP_DOMAIN || "https://localhost.ad24.com.br";
        
        setProgress("Registering automation activities...");
        
        // Configurações das atividades de bizproc
        const bizprocActivities = [
          {
            CODE: "edna_send_text_message",
            HANDLER: `${appDomain}/api/edna/send-text`,
            NAME: "Send TEXT message template",
            USE_SUBSCRIPTION: "N",
            PROPERTIES: {
              EdnaApiKey: {
                Name: "Edna API Key",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              CascadeId: {
                Name: "Cascade ID",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              NumberTo: {
                Name: "Destination WhatsApp Number",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              HeaderType: {
                Name: "Select Header Type",
                Type: "select",
                Options: {
                  TEXT: "TEXT",
                  IMAGE: "IMAGE",
                  VIDEO: "VIDEO",
                  FILE: "FILE"
                },
                Required: "N",
                Multiple: "N"
              },
              Header: {
                Name: "Text Header or Drive Link to Video, Image or File Header",
                Type: "string",
                Required: "N",
                Multiple: "N"
              },
              Text: {
                Name: "Text",
                Type: "text",
                Required: "Y",
                Multiple: "N"
              },
              buttonType1: {
                Name: "Button Type 01",
                Type: "select",
                Options: {
                  URL: "URL",
                  PHONE: "PHONE",
                  QUICK_REPLY: "QUICK_REPLY"
                },
                Required: "N",
                Multiple: "N"
              },
              buttonText1: {
                Name: "Button Text 01",
                Type: "string",
                Required: "N",
                Multiple: "N"
              },
              buttonUrl1: {
                Name: "Button URL 01",
                Type: "string",
                Required: "N",
                Multiple: "N"
              },
              buttonType2: {
                Name: "Button Type 02",
                Type: "select",
                Options: {
                  URL: "URL",
                  PHONE: "PHONE",
                  QUICK_REPLY: "QUICK_REPLY"
                },
                Required: "N",
                Multiple: "N"
              },
              buttonText2: {
                Name: "Button Text 02",
                Type: "string",
                Required: "N",
                Multiple: "N"
              },
              buttonUrl2: {
                Name: "Button URL 02",
                Type: "string",
                Required: "N",
                Multiple: "N"
              },
              Footer: {
                Name: "Footer",
                Type: "string",
                Required: "N",
                Multiple: "N"
              }
            },
            RETURN_PROPERTIES: {
              Sucesso: {
                Name: "Sucesso",
                Type: "bool",
                Required: "N",
                Multiple: "N"
              },
              MensagemErro: {
                Name: "Mensagem de erro",
                Type: "text",
                Required: "N",
                Multiple: "N"
              }
            }
          },
          {
            CODE: "edna_send_image_message",
            HANDLER: `${appDomain}/api/edna/send-image`,
            NAME: "Send IMAGE message template",
            USE_SUBSCRIPTION: "N",
            PROPERTIES: {
              EdnaApiKey: {
                Name: "Edna API Key",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              CascadeId: {
                Name: "Cascade ID",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              NumberTo: {
                Name: "Destination WhatsApp Number",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              Text: {
                Name: "Text",
                Type: "text",
                Required: "N",
                Multiple: "N"
              },
              DriveLink: {
                Name: "Drive Link to Image File",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              }
            },
            RETURN_PROPERTIES: {
              Sucesso: {
                Name: "Success",
                Type: "bool",
                Required: "N",
                Multiple: "N"
              },
              MensagemErro: {
                Name: "Error message",
                Type: "text",
                Required: "N",
                Multiple: "N"
              }
            }
          },
          {
            CODE: "edna_send_pdf_message",
            HANDLER: `${appDomain}/api/edna/send-pdf`,
            NAME: "Send PDF message template",
            USE_SUBSCRIPTION: "N",
            PROPERTIES: {
              EdnaApiKey: {
                Name: "Edna API Key",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              CascadeId: {
                Name: "Cascade ID",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              NumberTo: {
                Name: "Destination WhatsApp Number",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              Text: {
                Name: "Text",
                Type: "text",
                Required: "N",
                Multiple: "N"
              },
              FileName: {
                Name: "File Name",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              DriveLinkToFile: {
                Name: "Drive Link to File",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              }
            },
            RETURN_PROPERTIES: {
              Sucesso: {
                Name: "Sucesso",
                Type: "bool",
                Required: "N",
                Multiple: "N"
              },
              MensagemErro: {
                Name: "Mensagem de erro",
                Type: "text",
                Required: "N",
                Multiple: "N"
              }
            }
          },
          {
            CODE: "edna_send_video_message",
            HANDLER: `${appDomain}/api/edna/send-video`,
            NAME: "Send VIDEO message template",
            USE_SUBSCRIPTION: "N",
            PROPERTIES: {
              EdnaApiKey: {
                Name: "Edna API Key",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              CascadeId: {
                Name: "Cascade ID",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              NumberTo: {
                Name: "Destination WhatsApp Number",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              HeaderText: {
                Name: "Header Text",
                Type: "string",
                Required: "N",
                Multiple: "N"
              },
              DriveLinkToVideo: {
                Name: "Drive Link to Video File",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              }
            },
            RETURN_PROPERTIES: {
              Sucesso: {
                Name: "Sucesso",
                Type: "bool",
                Required: "N",
                Multiple: "N"
              },
              MensagemErro: {
                Name: "Mensagem de erro",
                Type: "text",
                Required: "N",
                Multiple: "N"
              }
            }
          },
          {
            CODE: "edna_verify_chat_window",
            HANDLER: `${appDomain}/api/edna/verify-chat-window`,
            NAME: "Verify Open Chat Window",
            USE_SUBSCRIPTION: "Y",
            PROPERTIES: {
              EdnaApiKey: {
                Name: "Edna API Key",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              },
              NumberTo: {
                Name: "Destination WhatsApp Number",
                Type: "string",
                Required: "Y",
                Multiple: "N"
              }
            },
            RETURN_PROPERTIES: {
              WindowExists: {
                Name: "Window Exists",
                Type: "bool",
                Required: "N",
                Multiple: "N"
              },
              ErrorMessage: {
                Name: "Error Message",
                Type: "text",
                Required: "N",
                Multiple: "N"
              }
            }
          }
        ];

        // Registrar todas as atividades de bizproc em batch (mais eficiente)
        const batchCalls = bizprocActivities.reduce((acc, activity, index) => {
          acc[`robot_${index}`] = ["bizproc.robot.add", activity];
          return acc;
        }, {} as Record<string, [string, Record<string, unknown>]>);
        
        await $b24.callBatch(batchCalls);
        
        setProgress("Completing installation...");
        
        // Notificar Bitrix24 que a instalação foi concluída
        await $b24.installFinish();
        
        setStatus("success");
      } catch (err) {
        console.error("Installation error:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
        setStatus("error");
      }
    }

    handleInstallation();
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        {status === "installing" && (
          <>
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <Spinner className="size-12 text-blue-600" />
              </div>
              <CardTitle>Installing application...</CardTitle>
              <CardDescription>
                Please wait while we configure your Bitrix24 integration.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-muted-foreground">
                {progress}
              </p>
            </CardContent>
          </>
        )}

        {status === "success" && (
          <>
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="rounded-full bg-green-100 p-3 dark:bg-green-900/20">
                  <CheckCircle2 className="size-8 text-green-600" />
                </div>
              </div>
              <CardTitle>Installation completed!</CardTitle>
              <CardDescription>
                The Edna WhatsApp extension has been successfully installed in your Bitrix24.
              </CardDescription>
            </CardHeader>
          </>
        )}

        {status === "error" && (
          <>
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="rounded-full bg-red-100 p-3 dark:bg-red-900/20">
                  <XCircle className="size-8 text-red-600" />
                </div>
              </div>
              <CardTitle>Installation error</CardTitle>
              <CardDescription>
                {error || "An error occurred during installation."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Button onClick={() => window.location.reload()}>
                Try again
              </Button>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}
