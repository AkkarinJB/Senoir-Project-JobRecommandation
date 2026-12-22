import { Injectable } from "@angular/core";
import Swal, { SweetAlertResult } from 'sweetalert2';
import { ConfirmOptions } from "../models/alert.model";
import { timeout } from "rxjs";

@Injectable({
    providedIn: 'root'
})

export class AlertService {

    success(
        title?:string,
        text?:string
    ): Promise<SweetAlertResult> {
        return Swal.fire({
            icon: 'success',
            title,
            text,
            confirmButtonText: 'ตกลง',
            confirmButtonColor: '#A03D24',
            buttonsStyling: true,
        });
    }

    error(
    title: string,
    text?: string
  ): Promise<SweetAlertResult> {
    return Swal.fire({
      icon: 'error',
      title,
      text,
      confirmButtonText: 'ตกลง',
      confirmButtonColor: '#dc2626',
    });
  }

  warning(
    title: string,
    text?: string
  ): Promise<SweetAlertResult> {
    return Swal.fire({
      icon: 'warning',
      title,
      text,
      confirmButtonText: 'ตกลง',
      confirmButtonColor: '#d97706',
    });
  }

  info(
    title: string,
    text?: string
  ): Promise<SweetAlertResult> {
    return Swal.fire({
      icon: 'info',
      title,
      text,
      confirmButtonText: 'ตกลง',
      confirmButtonColor: '#2563eb',
    });
  }

  async confirm(
    options: ConfirmOptions
  ): Promise<boolean> {

    const result = await Swal.fire({
      icon: options.icon ?? 'question',
      title: options.title,
      text: options.text,
      showCancelButton: true,
      confirmButtonText:
        options.confirmText ?? 'ยืนยัน',
      cancelButtonText:
        options.cancelText ?? 'ยกเลิก',
      confirmButtonColor: '#2563eb',
      cancelButtonColor: '#64748b',
      reverseButtons: true,
      focusCancel: true,
    });
    return result.isConfirmed;
  }

   toastSuccess(message: string): Promise<SweetAlertResult> {
    return Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: message,
      showConfirmButton: false,
      timer: 500,
      timerProgressBar: true,
    });
  }


  toastError(message: string): Promise<SweetAlertResult> {
    return Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'error',
      title: message,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
    });
  }


  loading(
    title = 'กำลังดำเนินการ...'
  ): Promise<SweetAlertResult> {
    return Swal.fire({
      title,
      timer:3000,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });
  }


  close(): void {
    timeout
    Swal.close();

  }
}