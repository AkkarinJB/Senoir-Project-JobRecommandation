import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { FormPageBase } from '../../../../shared/base/form-page-base';
import { ERROR_MESSAGES } from '../../../../core/errors/error-message';
import { AlertService } from '../../../../core/services/alert.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html'
})
export class LoginComponent extends FormPageBase {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private alert = inject(AlertService);

  username = '';
  password = '';

  async submit(): Promise<void> {
    if (!this.username || !this.password) {
      await this.alert.warning(
        'กรุณากรอกข้อมูล',
        'ชื่อผู้ใช้เเละรหัสผ่าน'
      );
      return;
    }

    if (this.isSubmitting()){
      return;
    }

    this.isSubmitting.set(true);
    this.clearMessages();

    try {
        const res = await firstValueFrom(
          this.authService.login({
            username: this.username,
            password: this.password
          })
        );

        this.alert.close();

        const returnUrl =
        this.route.snapshot.queryParamMap.get('returnUrl');

        const safeReturnUrl =
        returnUrl?.startsWith('/') && !returnUrl.startsWith('//')
          ? returnUrl
          : null;

         const targetUrl =
        safeReturnUrl ??
        this.authService.homePathForRole(res.role);

        await this.alert.success(
        'เข้าสู่ระบบสำเร็จ'
      );

        await this.router.navigateByUrl(targetUrl);

     } catch (err) {

      this.alert.close();


      await this.alert.error(
        'เข้าสู่ระบบไม่สำเร็จ',
        ERROR_MESSAGES.AUTH.LOGIN_FAILED
      );

    } finally {
      this.isSubmitting.set(false);

    }
  }
}
