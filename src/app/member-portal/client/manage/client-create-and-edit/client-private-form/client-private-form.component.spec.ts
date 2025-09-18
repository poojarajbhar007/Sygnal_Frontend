import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientPrivateFormComponent } from './client-private-form.component';

describe('ClientPrivateFormComponent', () => {
  let component: ClientPrivateFormComponent;
  let fixture: ComponentFixture<ClientPrivateFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientPrivateFormComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientPrivateFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
